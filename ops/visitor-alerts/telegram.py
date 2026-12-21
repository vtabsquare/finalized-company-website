"""VTAB Square optional visitor alerts. Install interactively, never pass tokens as arguments."""
import datetime as dt
import getpass
import hashlib
import ipaddress
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import time
import urllib.request
import urllib.error
import warnings
import xml.etree.ElementTree as ET

LOG = Path('/var/log/nginx/vtabsquare-website.access.log')
SITEMAP = Path('/var/www/vtabsquare-company-website/dist/sitemap.xml')
BASE = Path('/opt/vtab-visitor-alerts')
CONFIG = Path('/etc/vtab-visitor-alerts/private.json')
NAME = 'vtab-visitor-alerts.service'
UNIT = Path('/etc/systemd/system') / NAME
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
ROW = re.compile(r'^(\S+) \S+ \S+ \[([^\]]+)\] "GET (\/[^ ]*) HTTP/[0-9.]+" (?:200|304) \S+ "([^"]*)" "([^"]*)"')
BOT = re.compile(r'bot|crawler|spider|slurp|curl|wget|headless|preview|facebookexternalhit|scanner|uptime|lighthouse|pagespeed|python|monitor|prerender|phantomjs|selenium', re.I)
EVENTS = {'/__vt_event/demo_open':'Demo form opened', '/__vt_event/contact_click':'Contact link clicked',
          '/__vt_event/email_click':'Email link clicked','/__vt_event/service_email_click':'Service email link clicked'}

class Stop(Exception):
    pass

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None

def call(token, method, **params):
    url = 'https://api.telegram.org/bot' + token + '/' + method
    req = urllib.request.Request(url, data=json.dumps(params).encode(), headers={'Content-Type':'application/json'})
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect()).open(req, timeout=15) as res:
            reply = json.loads(res.read(4_000_000))
        if reply.get('ok'):
            return reply['result']
    except urllib.error.HTTPError as exc:
        raise Stop('Telegram rejected '+method+' (HTTP '+str(exc.code)+'). Check the bot token and private chat.') from None
    except Exception:
        pass
    raise Stop('Could not complete Telegram '+method+'. Check network and bot settings.')

def send(token, chat, message):
    call(token,'sendMessage',chat_id=chat,text=message,protect_content=True,link_preview_options={'is_disabled':True})

def private_match(updates, code, since):
    ids=set()
    for item in updates:
        m=item.get('message',{})
        c=m.get('chat',{})
        u=m.get('from',{})
        if (c.get('type')=='private' and isinstance(c.get('id'),int) and c['id']>0
            and u.get('id')==c['id'] and not u.get('is_bot') and 'forward_origin' not in m
            and m.get('date',0)>=since-5 and m.get('text','').strip()==code):
            ids.add(c['id'])
    if len(ids)>1:
        raise Stop('Multiple matches. Restart pairing with a fresh code.')
    return next(iter(ids),None)

def pair():
    if not sys.stdin.isatty():
        raise Stop('Run from an interactive terminal.')
    with warnings.catch_warnings():
        warnings.simplefilter('error',getpass.GetPassWarning)
        token=getpass.getpass('Paste BotFather token (hidden), then press Enter: ').strip()
    if not re.fullmatch(r'[0-9]{5,20}:[A-Za-z0-9_-]{25,150}',token):
        raise Stop('Token format not recognised. Copy the entire token from BotFather.')
    bot=call(token,'getMe')
    if call(token,'getWebhookInfo').get('url'):
        raise Stop('This bot already has a webhook. Use a new dedicated bot.')
    code='VTAB-'+secrets.token_hex(5).upper()
    since=int(time.time())
    print('Send this exact code to @'+bot['username']+' in a PRIVATE Telegram chat within five minutes:')
    print(code,flush=True)
    until=time.monotonic()+300
    while time.monotonic()<until:
        updates=call(token,'getUpdates',timeout=5,limit=100)
        chat=private_match(updates,code,since)
        if chat:
            break
        if len(updates)>=100:
            raise Stop('This bot has an existing message backlog. Use a new dedicated bot.')
        time.sleep(2)
    else:
        raise Stop('Pairing timed out. Run setup again for a new code.')
    pin=str(secrets.randbelow(900000)+100000)
    send(token,chat,'VTAB Square • Private delivery test\nEnter '+pin+' only in your DigitalOcean terminal. Alerts are still off.')
    if input('Enter the six digits received on your phone: ').strip()!=pin:
        raise Stop('Code mismatch. Alerts remain off.')
    return {'token':token,'chat':chat}

def routes():
    prefix='https://www.vtabsquare.com'
    allowed=set()
    for el in ET.parse(SITEMAP).iter():
        if el.tag.split('}')[-1]!='loc':
            continue
        url=(el.text or '').strip()
        if url.startswith(prefix+'/'):
            route=url[len(prefix):].rstrip('/') or '/'
            if re.fullmatch(r'/[a-z0-9/-]{0,180}', route) and not route.startswith(('/seo-intelligence','/admin','/auth','/api/')):
                allowed.add(route)
    if '/' not in allowed:
        raise Stop('No public VTAB homepage in sitemap.')
    return sorted(allowed)

def source(ref):
    try:
        from urllib.parse import urlsplit
        host=urlsplit(ref).hostname or ''
    except ValueError:
        return 'Unknown'
    for domain,label in [('google.com','Google'),('google.co.uk','Google'),('google.co.in','Google'),
                         ('linkedin.com','LinkedIn'),('bing.com','Bing'),('vtabsquare.com','Internal')]:
        if host==domain or host.endswith('.'+domain):
            return label
    return 'Other referral' if host else 'Direct or unknown'

class Filter:
    def __init__(self, paths):
        self.paths=set(paths)
        self.key=secrets.token_bytes(16)
        self.seen={}
    def parse(self,line,now):
        match=ROW.match(line)
        if not match:
            return
        address,stamp,path,ref,ua=match.groups()
        path=path.partition('?')[0].rstrip('/') or '/'
        event=EVENTS.get(path)
        if (not event and path not in self.paths) or BOT.search(ua) or 'Mozilla/' not in ua:
            return
        try:
            ip=ipaddress.ip_address(address)
            when=dt.datetime.strptime(stamp,'%d/%b/%Y:%H:%M:%S %z')
        except ValueError:
            return
        if ip.is_loopback or not -10 <= now-when.timestamp() <= 120:
            return
        # In-memory, per-process, keyed fingerprint. No identifiers in messages or state on disk.
        fp=hashlib.blake2s(ip.packed+ua.encode(),key=self.key,digest_size=16).digest()
        k=(fp,event)
        if len(self.seen)>10000:
            self.seen={a:b for a,b in self.seen.items() if b>now}
            if len(self.seen)>10000:
                return
        old=self.seen.get(k,0)
        self.seen[k]=now+(300 if event else 1800)
        if old>now:
            return
        clock=when.astimezone(IST).strftime('%d %b %Y, %I:%M %p IST')
        if event:
            return 'VTAB Square • '+event+'\nInterest signal only\n'+clock
        label='Home' if path=='/' else path
        device='Mobile or tablet' if re.search(r'Android|Mobile|iPad|iPhone',ua,re.I) else 'Desktop or other'
        return 'VTAB Square • Likely new visit\nPage: '+label+'\n'+device+' • '+source(ref)+'\n'+clock

def follow():
    # Skip history on startup. Reopen the dedicated log when Nginx rotates it.
    f=LOG.open('rb')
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
            time.sleep(0.4)
            try:
                info=LOG.stat()
            except FileNotFoundError:
                continue
            if info.st_ino!=os.fstat(f.fileno()).st_ino:
                f.close()
                f=LOG.open('rb')
                partial=b''
            elif info.st_size<f.tell():
                f.seek(0)
                partial=b''
    finally:
        f.close()

def run():
    config=json.loads((Path(os.environ['CREDENTIALS_DIRECTORY'])/'private.json').read_text())
    filt=Filter(config['paths'])
    next_send=0
    for line in follow():
        message=filt.parse(line,time.time())
        if not message:
            continue
        time.sleep(max(0,next_send-time.monotonic()))
        try:
            send(config['token'],config['chat'],message)
        except Stop as e:
            print(str(e),file=sys.stderr,flush=True)
        next_send=time.monotonic()+1.15

SERVICE = """[Unit]
Description=VTAB Square private Telegram visitor notifications
After=network-online.target nginx.service
Wants=network-online.target
StartLimitIntervalSec=120
StartLimitBurst=4

[Service]
Type=exec
DynamicUser=yes
SupplementaryGroups=adm
LoadCredential=private.json:/etc/vtab-visitor-alerts/private.json
ExecStart=/usr/bin/python3 -I -B /opt/vtab-visitor-alerts/telegram.py run
Restart=on-failure
RestartSec=10
Environment=LC_ALL=C.UTF-8
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
NoNewPrivileges=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
CapabilityBoundingSet=
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6
TemporaryFileSystem=/var/log:ro
BindReadOnlyPaths=/var/log/nginx
UMask=0077
LimitCORE=0

[Install]
WantedBy=multi-user.target
"""

def ctl(*args):
    subprocess.run(['/usr/bin/systemctl',*args],check=True)

def check():
    if os.geteuid()!=0 or not Path('/run/systemd/system').is_dir():
        raise Stop('Use the DigitalOcean console as root on the website Droplet.')
    if any(os.path.lexists(p) for p in [BASE,CONFIG.parent,UNIT]):
        raise Stop('An installation already exists. Check systemctl status '+NAME+' before retrying.')
    if LOG.is_symlink() or not LOG.is_file():
        raise Stop('Dedicated VTAB Nginx log missing. No changes made.')
    import grp
    adm=grp.getgrnam('adm').gr_gid
    for p,mask in [(LOG.parent,0o010),(LOG,0o040)]:
        info=p.stat()
        if not ((info.st_gid==adm and info.st_mode & mask) or info.st_mode & (mask>>3)):
            raise Stop('Service cannot read the site log. No permissions changed.')
    if LOG.stat().st_size:
        with LOG.open('rb') as f:
            f.seek(max(0,LOG.stat().st_size-131072))
            if not any(ROW.match(line.decode('utf-8','replace')) for line in f):
                raise Stop('No compatible GET entries in the dedicated log. Visit the homepage and retry.')
    return routes()

def exclusive(path, content, mode):
    fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,mode)
    with os.fdopen(fd,'w') as f:
        f.write(content)
        os.fchmod(f.fileno(),mode)

def install(config):
    created=[]
    try:
        BASE.mkdir(mode=0o755)
        created.append(BASE)
        BASE.chmod(0o755)
        CONFIG.parent.mkdir(mode=0o700)
        created.append(CONFIG.parent)
        exclusive(BASE/'telegram.py',Path(__file__).read_text(),0o644)
        exclusive(CONFIG,json.dumps(config),0o600)
        exclusive(UNIT,SERVICE,0o644)
        created.append(UNIT)
        ctl('daemon-reload')
        ctl('enable','--now',NAME)
        time.sleep(3)
        ctl('is-active','--quiet',NAME)
        if int(subprocess.check_output(['/usr/bin/systemctl','show',NAME,'-p','NRestarts','--value'])):
            raise Stop('Service restarted during initial check.')
    except BaseException:
        if UNIT in created:
            subprocess.run(['/usr/bin/systemctl','disable','--now',NAME],check=False)
            UNIT.unlink(missing_ok=True)
        for path in [BASE,CONFIG.parent]:
            if path in created:
                shutil.rmtree(path)
        subprocess.run(['/usr/bin/systemctl','daemon-reload'],check=False)
        raise

def setup():
    try:
        paths=check()
    except Stop as exc:
        print(str(exc))
        if input('Type TEST to check private Telegram delivery without installing: ').strip()=='TEST':
            pair()
            print('Delivery confirmed. No credentials saved and alerts remain off.')
        return
    print('VTAB Square | Telegram visitor alerts')
    print('Use a new dedicated bot. This setup sends a private test, then waits for your approval.')
    config=pair()
    print('Phone verified. Type ENABLE to save the token locally and start the notification service.')
    print('This will send Telegram the public page, broad device and referral category, and IST time for likely visits, plus demo/contact clicks.')
    print('It reads new Nginx log entries independently of GA4. Review your visitor privacy notice first.')
    print('No IP addresses, raw referrers, query strings, or form contents are included in messages.')
    if input('ENABLE or Enter to cancel: ').strip()!='ENABLE':
        print('Cancelled. Nothing saved.')
        return
    install(dict(config,paths=paths))
    print('VTAB TELEGRAM ALERTS ACTIVE')
    print('Open https://www.vtabsquare.com/ from your phone using mobile data to verify a visit alert.')
    print('Pause with: systemctl stop '+NAME)
    print('Turn off across reboots with: systemctl disable --now '+NAME)

if __name__=='__main__':
    try:
        if sys.argv[1:]==['run']:
            run()
        elif sys.argv[1:]==['setup']:
            setup()
        else:
            raise Stop('Expected setup or run.')
    except Stop as exc:
        print(str(exc),file=sys.stderr)
        sys.exit(1)
    except KeyboardInterrupt:
        print('Cancelled.',file=sys.stderr)
        sys.exit(1)
    except Exception as exc:
        print('VTAB alerts stopped ('+type(exc).__name__+'). No credential details printed.',file=sys.stderr)
        sys.exit(1)
