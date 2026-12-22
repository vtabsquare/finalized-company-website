"""Local one-way adapter for the site's existing private lead-event log."""
import datetime as dt
import hashlib
import json
import os
import re
import stat
import sys
import time
from pathlib import Path

LOG=Path('/var/log/vtabsquare-lead-events.log')
SIGNALS=Path('/var/lib/vtab-lead-intelligence/events.log')
CONSULT={f'consult_{x}':f'consult_{x}' for x in ('hot','warm','cold')}
BOOKINGS=Path('/var/lib/vtab-bookings')
FEED=Path('/run/vtab-receipts/events.json')
KINDS={'enquiry_received':'enquiry','demo_booked':'booking','booking_confirmed':'booking'}

def parse(line,kinds=KINDS):
    parts=line.split('|',2)
    if len(parts)<2 or parts[1].strip() not in kinds:
        return
    try:
        stamp=dt.datetime.fromisoformat(parts[0].strip().replace('Z','+00:00'))
        if stamp.tzinfo is None:
            return
        return int(stamp.timestamp()), kinds[parts[1].strip()]
    except (ValueError,OverflowError):
        return

def confirm(ref):
    if not re.fullmatch(r'[A-Za-z0-9_-]{4,64}',ref):
        raise ValueError('Use only a non-personal internal booking reference.')
    BOOKINGS.mkdir(mode=0o700,exist_ok=True)
    file=BOOKINGS/hashlib.sha256(ref.encode()).hexdigest()
    try:
        file.touch(mode=0o600,exist_ok=False)
    except FileExistsError:
        return False
    return True

def read_tail(path,kinds=KINDS):
    fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
    with os.fdopen(fd,'rb') as stream:
        info=os.fstat(fd)
        if not stat.S_ISREG(info.st_mode):
            raise ValueError('Expected regular log')
        start=max(0,info.st_size-524288)
        stream.seek(start)
        if start:
            stream.readline(524288)
        for line in stream.read(524288).split(b'\n')[:-1]:
            event=parse(line.decode('utf-8','replace'),kinds)
            if event:
                yield event

def snapshot(now):
    # Only seconds, fixed types and counts cross the privilege boundary.
    counts={}
    def add(stamp,kind):
        if now-86400<=stamp<=now+10:
            key=(stamp,kind)
            counts[key]=counts.get(key,0)+1
    available=False
    try:
        for stamp,kind in read_tail(LOG):
            add(stamp,kind)
        available=True
    except (OSError,ValueError):
        pass
    try:
        for stamp,kind in read_tail(SIGNALS,CONSULT):
            add(stamp,kind)
    except (OSError,ValueError):
        pass
    for f in BOOKINGS.glob('*'):
        if re.fullmatch('[a-f0-9]{64}',f.name):
            add(int(f.stat().st_mtime),'booking')
    return dict(available=available,events=[[s,k,n] for (s,k),n in sorted(counts.items())])

def main():
    prior=None
    last=0
    signature=None
    while True:
        now=int(time.time())
        current=[]
        for path in (LOG, BOOKINGS, SIGNALS):
            try:
                st=path.lstat()
                current.append((st.st_ino,st.st_size,st.st_mtime_ns))
            except OSError:
                current.append(None)
        if current==signature and now-last<30:
            time.sleep(3)
            continue
        signature=current
        data=snapshot(now)
        if prior!=data or now-last>=30:
            tmp=FEED.with_suffix('.new')
            tmp.write_text(json.dumps(dict(data,heartbeat=now)))
            tmp.chmod(0o640)
            tmp.replace(FEED)
            prior,last=data,now
        time.sleep(3)

if __name__=='__main__':
    if sys.argv[1:]==['watch']:
        main()
    elif len(sys.argv)==3 and sys.argv[1]=='booked' and os.geteuid()==0:
        print('Booking recorded' if confirm(sys.argv[2]) else 'Already recorded')
    else:
        sys.exit('Use watch or booked INTERNAL_REFERENCE as root.')
