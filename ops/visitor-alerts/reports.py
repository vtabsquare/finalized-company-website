"""Aggregate by 9 pm IST boundaries. Keep only recent counts and a bounded outbox."""
from collections import Counter
import datetime as dt
import sqlite3
import time
from location_db import MARKETS, CREDIT

IST=dt.timezone(dt.timedelta(hours=5,minutes=30))
DAY=dt.timedelta(days=1)

def window(now):
    return (dt.datetime.fromtimestamp(now,IST)-dt.timedelta(hours=21)).date()+DAY

def clock(stamp):
    return dt.datetime.fromtimestamp(stamp,IST).strftime('%d %b %Y, %I:%M %p IST')

class Store:
    @classmethod
    def sender(cls,path):
        instance=cls.__new__(cls)
        instance.db=sqlite3.connect(path,timeout=20)
        return instance
    def __init__(self,path,now):
        db=self.db=sqlite3.connect(path)
        db.executescript("""
        CREATE TABLE IF NOT EXISTS tally(day TEXT, label TEXT, n INTEGER, PRIMARY KEY(day,label));
        CREATE TABLE IF NOT EXISTS state(k TEXT PRIMARY KEY, v TEXT);
        CREATE TABLE IF NOT EXISTS receipts(stamp INTEGER,kind TEXT,n INTEGER,PRIMARY KEY(stamp,kind));
        CREATE TABLE IF NOT EXISTS queue(id INTEGER PRIMARY KEY,priority INTEGER,text TEXT,due INTEGER,tries INTEGER);
        """)
        self.start=int(self.get('start') or now)
        self.put('start',self.start)
        self.put('next',self.get('next') or window(now).isoformat())
        last=int(self.get('heartbeat') or now)
        if now-last>180:
            day=max(window(last),window(now)-28*DAY)
            while day<=window(now):
                self.add(day,'gap')
                day+=DAY
        self.put('heartbeat',int(now))
        db.commit()
    def get(self,key):
        row=self.db.execute('SELECT v FROM state WHERE k=?',(key,)).fetchone()
        return row[0] if row else None
    def put(self,key,value):
        self.db.execute('INSERT OR REPLACE INTO state VALUES(?,?)',(key,str(value)))
    def add(self,day,label,n=1):
        self.db.execute('INSERT INTO tally VALUES(?,?,?) ON CONFLICT(day,label) DO UPDATE SET n=n+excluded.n',(day.isoformat(),label,n))
    def totals(self,end,days=1):
        return Counter(dict(self.db.execute('SELECT label,sum(n) FROM tally WHERE day>? AND day<=? GROUP BY label',((end-days*DAY).isoformat(),end.isoformat()))))
    def enqueue(self,text,priority=2):
        # Preserve lead alerts and summaries ahead of routine activity.
        if self.db.execute('SELECT count(*) FROM queue').fetchone()[0]>=500:
            candidate=self.db.execute('SELECT id FROM queue WHERE priority>=? ORDER BY priority DESC,id LIMIT 1',(priority,)).fetchone()
            if not candidate:
                return
            self.db.execute('DELETE FROM queue WHERE id=?',candidate)
        self.db.execute('INSERT INTO queue(priority,text,due,tries) VALUES(?,?,0,0)',(priority,text))
    def dispatch(self,now,send):
        row=self.db.execute('SELECT id,text,tries FROM queue WHERE due<=? ORDER BY priority,id LIMIT 1',(now,)).fetchone()
        if not row:
            return False
        i,msg,tries=row
        try:
            send(msg)
        except Exception:
            print('Telegram delivery failed. Retrying with backoff.',flush=True)
            self.db.execute('UPDATE queue SET due=?,tries=? WHERE id=?',(now+min(900,10*2**min(tries,7)),tries+1,i))
        else:
            self.db.execute('DELETE FROM queue WHERE id=?',(i,))
        self.db.commit()
        return True
    def receipt(self,stamp,kind,n):
        if stamp<self.start or kind not in ('enquiry','booking','consult_hot','consult_warm','consult_cold') or type(n)!=int or n<1:
            return
        old=self.db.execute('SELECT n FROM receipts WHERE stamp=? AND kind=?',(stamp,kind)).fetchone()
        delta=n-(old[0] if old else 0)
        if delta<=0:
            return
        self.db.execute('INSERT OR REPLACE INTO receipts VALUES(?,?,?)',(stamp,kind,n))
        self.add(window(stamp),kind,delta)
        msg='Demo booking confirmed' if kind=='booking' else 'Demo or enquiry request received\nCheck the sales inbox to follow up.'
        if kind.startswith('consult_'):
            msg='New consultation · '+kind.split('_')[1].title()+' priority\nReview details in Admin → Lead inbox.'
        self.enqueue(f'VTAB Square • {msg}\nCount: {delta}\n{clock(stamp)}',0)
    def report(self,end,weekly=False):
        days=7 if weekly else 1
        begin=end-days*DAY
        a=self.totals(end,days)
        b=self.totals(begin,days)
        def covered(start,counts):
            return start>=window(self.start) and not counts['gap']
        comparable=weekly and covered(begin-days*DAY,b) and covered(begin,a)
        def stat(k):
            return str(a[k])+(f" ({a[k]-b[k]:+d})" if comparable else '')
        title='Weekly international traffic' if weekly else 'Daily visitor summary'
        lines=['VTAB Square • '+title,f'{begin:%d %b} – {end:%d %b %Y} · 9 PM to 9 PM IST']
        if not covered(begin,a):
            lines.append('Partial period · monitoring started or paused during this window.')
        if weekly:
            lines.append('Changes vs previous week in brackets' if comparable else 'Awaiting two complete weeks for comparison.')
        lines.extend(['Likely visits: '+stat('visits'),'Outside India: '+stat('international'),
            'Unknown location: '+stat('geo:??'),'Target markets: '+stat('target'),
            'Service interest alerts: '+stat('interest'),'Demo opens: '+stat('open'),
            'Contact / email clicks: '+stat('contact')])
        if a['feed_gap']:
            lines.append('Enquiry log coverage incomplete')
        lines.extend(['Recorded requests: '+stat('enquiry'),'Confirmed bookings recorded: '+stat('booking')])
        lines.append('Consultations · Hot '+stat('consult_hot')+' · Warm '+stat('consult_warm')+' · Cold '+stat('consult_cold'))
        if a['browser']:
            lines.append('Additional browser reports, unverified: '+str(a['browser']))
        lines.append('Target market visits')
        markets=[name+' '+stat('geo:'+code) for code,name in MARKETS.items() if weekly or a['geo:'+code]]
        lines.append(' · '.join(markets) or 'None detected')
        top=sorted(((v,k[4:]) for k,v in a.items() if k.startswith('geo:') and k[4:] not in MARKETS and k[4:] not in ('IN','??')), reverse=True)[:5]
        if top:
            lines.append('Other international markets: '+', '.join(f'{code} {n}' for n,code in top))
        lines.append(CREDIT)
        return '\n'.join(lines)
    def schedule(self,now):
        day=max(dt.date.fromisoformat(self.get('next')),window(now)-7*DAY)
        while day<window(now):
            self.enqueue(self.report(day),0)
            if day.weekday()==6:
                self.enqueue(self.report(day,True),0)
            day+=DAY
            self.put('next',day.isoformat())
        if int(now)-int(self.get('heartbeat'))>=60:
            self.put('heartbeat',int(now))
            self.db.execute('DELETE FROM receipts WHERE stamp<?',(now-172800,))
            self.db.execute('DELETE FROM tally WHERE day<?',((day-28*DAY).isoformat(),))
        self.db.commit()
