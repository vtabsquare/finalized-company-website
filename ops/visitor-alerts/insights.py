"""VTAB Telegram alerts v2. Reuses the original service's private credential."""
import sys
from pathlib import Path
# python -I excludes the script directory. Only load from root-installed code.
HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE/'vendor')]
from collections import OrderedDict
import hashlib
import ipaddress
import json
import os
import re
import secrets
import threading
import time
import datetime as dt
import telegram as original
from location_db import Location, MARKETS, CREDIT, refresh, reason, PROBES
from receipts import FEED
from reports import Store, clock, window

INTEREST={
    'interest_databricks':'/sql-server-to-databricks-migration',
    'interest_powerbi':'/power-bi-consulting-services',
    'interest_biqa':'/power-bi-testing-services',
    'interest_qlik':'/qlik-to-power-bi-migration',
    'interest_tableau':'/tableau-to-power-bi-migration'}
EVENT='/__vt_event/'
POST=re.compile(r'^(\S+) \S+ \S+ \[([^\]]+)\] "POST (/api/enquiry/?) HTTP/[0-9.]+" 20[0-2] \S+ "([^"]*)" "([^"]*)"')
STATE=Path('/var/lib/vtab-visitor-alerts')
GEO=STATE/'geo'
DB=STATE/'reports.sqlite3'

class Monitor:
    def __init__(self,store,paths,locate):
        self.data=store
        self.paths=set(paths)
        self.locate=locate
        self.secret=secrets.token_bytes(16)
        self.seen=OrderedDict()
        self.feed=None
        self.feed_ok=None
        self.check_at=0
    def repeat(self,key,now,seconds):
        old=self.seen.pop(key,0)
        self.seen[key]=now+seconds
        if len(self.seen)>20000:
            self.seen.popitem(last=False)
        return old>now
    def traffic(self,line,now):
        match=original.ROW.match(line) or POST.match(line)
        if not match:
            return
        addr,stamp,path,ref,ua=match.groups()
        if 'Mozilla/' not in ua or original.BOT.search(ua):
            return
        path=path.partition('?')[0].rstrip('/') or '/'
        action=original.EVENTS.get(path)
        service=INTEREST.get(path.removeprefix(EVENT)) if path.startswith(EVENT) else None
        post=match.re is POST
        reported=path==EVENT+'enquiry_success'
        if not (action or service or post or reported or path in self.paths):
            return
        try:
            ip=ipaddress.ip_address(addr)
            when=dt.datetime.strptime(stamp,'%d/%b/%Y:%H:%M:%S %z').timestamp()
        except (ValueError,OverflowError):
            return
        if ip.is_loopback or not -10<=now-when<=120:
            return
        fp=hashlib.blake2s(ip.packed+ua.encode(),key=self.secret,digest_size=16).digest()
        day=window(when)
        if post:
            self.repeat((fp,'posted'),now,90)
            return
        if reported:
            # Never treat a browser beacon or HTTP status alone as a lead.
            if self.seen.pop((fp,'posted'),0)>now and self.feed_ok is False:
                self.data.add(day,'browser')
                self.data.enqueue('VTAB Square • Browser reported form acceptance\nServer receipt unavailable. Verify your sales inbox.\n'+clock(when),1)
            return
        if action:
            if self.repeat((fp,action),now,300):
                return
            self.data.add(day,'open' if path==EVENT+'demo_open' else 'contact')
            label=action+' · interest only'
            new=hot=False
        else:
            path=service or path
            new=not self.repeat((fp,'visit'),now,1800)
            hot=path in INTEREST.values() and not self.repeat((fp,path),now,1800)
            if not new and not hot:
                return
            label='Likely new visit' if new else 'Service page viewed'
            if hot:
                label+=' · High interest'
                self.data.add(day,'interest')
        code,place=self.locate(ip)
        if new:
            self.data.add(day,'visits')
            self.data.add(day,'geo:'+code)
            if code not in ('??','IN'):
                self.data.add(day,'international')
            if code in MARKETS:
                self.data.add(day,'target')
        device='Mobile or tablet' if re.search('Android|Mobile|iPad|iPhone',ua,re.I) else 'Desktop or other'
        lines=['VTAB Square • '+label]
        if code in MARKETS:
            lines.append('🎯 Priority market · '+MARKETS[code])
        if not action:
            lines.append('Page: '+('Home' if path=='/' else path))
        lines.extend([place,device+' · '+original.source(ref),clock(when)])
        if code!='??':
            lines.append(CREDIT)
        self.data.enqueue('\n'.join(lines),1 if hot or code in MARKETS else 2)

    def poll(self,now):
        if now<self.check_at:
            return
        self.check_at=now+2
        try:
            raw=FEED.read_bytes()
            body=json.loads(raw)
            healthy=abs(now-body['heartbeat'])<90
            ok=healthy and body['available']
            if healthy and self.feed!=raw:
                for stamp,kind,n in body['events']:
                    if stamp<=now+10:
                        self.data.receipt(stamp,kind,n)
                self.feed=raw
        except (OSError,ValueError,KeyError,TypeError):
            ok=False
        if self.feed_ok!=ok:
            print('Enquiry log: '+('available' if ok else 'unavailable, browser reports only'),flush=True)
        self.feed_ok=ok
        if not ok and self.data.get('gap_day')!=window(now).isoformat():
            self.data.add(window(now),'feed_gap')
            self.data.put('gap_day',window(now).isoformat())
        self.data.schedule(now)

def follow(path):
    # Yield idle ticks, including when the site has no traffic at report time.
    f=path.open('rb')
    try:
        f.seek(0,2)
        partial=b''
        while True:
            line=f.readline(65537)
            if line:
                partial=(partial+line)[:65537]
                if line.endswith(b'\n'):
                    if len(partial)<=65536:
                        yield partial.decode('utf-8','replace')
                    partial=b''
                continue
            yield None
            time.sleep(0.45)
            try:
                info=path.stat()
            except FileNotFoundError:
                continue
            if info.st_ino!=os.fstat(f.fileno()).st_ino:
                try:
                    fresh=path.open('rb')
                except FileNotFoundError:
                    continue
                f.close()
                f=fresh
                partial=b''
            elif info.st_size<f.tell():
                f.seek(0)
                partial=b''
    finally:
        f.close()

def update():
    delay=300
    while True:
        try:
            selected=refresh(GEO)
            check=Location(GEO)
            check.check()
            try:
                for version in selected:
                    if not any(check(ip)[0]!='??' for ip in PROBES[version]):
                        raise RuntimeError('lookup')
                    print(f'Geo IPv{version} lookup OK: '+selected[version].name,flush=True)
            finally:
                for _,reader in check.readers.values():
                    reader.close()
            if len(selected)==2:
                print('Geo ready: local country and city database loaded',flush=True)
                delay=300
                time.sleep(43200)
                continue
            print('Geo partial: one address family unavailable',flush=True)
        except Exception as exc:
            print('Geo refresh failed: '+reason(exc),flush=True)
        print(f'Geo retry in {delay} seconds',flush=True)
        time.sleep(delay)
        delay=min(delay*2,43200)

def deliver(config):
    # A slow Telegram request must not block log reads or scheduled aggregation.
    out=Store.sender(DB)
    while True:
        sent=out.dispatch(time.time(),lambda msg:original.send(config['token'],config['chat'],msg))
        time.sleep(1.15 if sent else 0.55)

def run():
    config=json.loads((Path(os.environ['CREDENTIALS_DIRECTORY'])/'private.json').read_text())
    GEO.mkdir(mode=0o700,exist_ok=True)
    data=Store(DB,time.time())
    data.db.execute('PRAGMA journal_mode=WAL')
    locate=Location(GEO)
    monitor=Monitor(data,config['paths'],locate)
    workers=[threading.Thread(target=deliver,args=(config,),daemon=True),threading.Thread(target=update,daemon=True)]
    for t in workers:
        t.start()
    for line in follow(original.LOG):
        now=time.time()
        if not all(t.is_alive() for t in workers):
            raise RuntimeError('worker stopped')
        if line:
            monitor.traffic(line,now)
        monitor.poll(now)
        if data.db.in_transaction:
            data.db.commit()

if __name__=='__main__':
    if sys.argv[1:]==['check']:
        import maxminddb
        print('VTAB v2 modules ready')
    else:
        run()
