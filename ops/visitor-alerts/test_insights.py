import datetime as dt
import gzip
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch, MagicMock
import insights as v
import reports
import receipts
import location_db as geo
from test_telegram import row, NOW

def epoch(day,hour=21,minute=0):
    return int(dt.datetime(2026,12,day,hour,minute,tzinfo=reports.IST).timestamp())

class Suite(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.folder=Path(self.tmp.name)
        self.db=self.folder/'db'
        self.s=reports.Store(self.db,NOW-120)
        self.addCleanup(self.s.db.close)
        self.m=v.Monitor(self.s,['/','/contact',*v.INTEREST.values()],lambda ip:('IE','Dublin, Ireland'))
    def messages(self):
        return [r[0] for r in self.s.db.execute('SELECT text FROM queue ORDER BY id')]
    def test_all_markets(self):
        for code,name in geo.MARKETS.items():
            reader=MagicMock()
            reader.get.return_value={'country':{'iso_code':code},'city':{'names':{'en':'Dublin'}}}
            self.assertEqual(geo.lookup(reader,'2001:4860:4860::8888'),(code,'Dublin, '+name))
            self.m.locate=lambda ip:(code,name)
            self.m.traffic(row(ua='Mozilla/5.0 '+code),NOW)
            self.assertIn('Priority market · '+name,self.messages()[-1])
        self.assertEqual(len(self.messages()),9)
        self.assertEqual(self.s.totals(reports.window(NOW))['international'],9)
        self.assertEqual(geo.lookup(None,'8.8.8.8')[0],'??')
        self.assertEqual(geo.lookup(reader,'127.0.0.1')[0],'??')
    def test_service_and_privacy(self):
        self.m.traffic(row('/?private=1'),NOW)
        for key,path in v.INTEREST.items():
            self.m.traffic(row(v.EVENT+key),NOW+1)
            self.m.traffic(row(path+'/'),NOW+2)
        self.m.traffic(row('/__vt_event/demo_open'),NOW+3)
        self.m.traffic(row('/__vt_event/email_click'),NOW+3)
        self.m.traffic(row('/__vt_event/enquiry_success'),NOW+3)
        self.m.traffic(row('/admin'),NOW+3)
        self.m.traffic(row('/contact',ua='Mozilla/5.0 Googlebot'),NOW+3)
        self.assertEqual(len(self.messages()),8)
        counts=self.s.totals(reports.window(NOW))
        self.assertEqual([counts[k] for k in ('interest','visits','contact','open','enquiry')],[5,1,1,1,0])
        dumped=''.join(self.s.db.iterdump())
        for unsafe in ['192.0.2','iPhone','private=','confidential','Mozilla','@example.com']:
            self.assertNotIn(unsafe,dumped)
    def test_service_landing_and_domestic(self):
        self.m.locate=lambda ip:('IN','India')
        self.m.traffic(row('/power-bi-testing-services/'),NOW)
        self.assertIn('High interest',self.messages()[0])
        self.assertNotIn('Priority',self.messages()[0])
        self.assertEqual(self.s.totals(reports.window(NOW))['international'],0)
    def test_browser_needs_both_signals_and_never_confirms(self):
        self.m.feed_ok=False
        success=row('/__vt_event/enquiry_success')
        self.m.traffic(success,NOW)
        self.m.traffic(row('/api/enquiry',status=400).replace('GET ','POST '),NOW)
        self.m.traffic(success,NOW)
        self.assertEqual(self.messages(),[])
        self.m.traffic(row('/api/enquiry').replace('GET ','POST '),NOW)
        self.m.traffic(success,NOW)
        self.m.traffic(success,NOW)
        self.assertEqual(len(self.messages()),1)
        self.assertIn('Verify',self.messages()[0])
        self.assertEqual(self.s.totals(reports.window(NOW))['enquiry'],0)
    def test_lead_and_booking(self):
        stamp=dt.datetime.fromtimestamp(NOW,dt.timezone.utc).isoformat()
        lead=self.folder/'lead'
        booking=self.folder/'bookings'
        feed=self.folder/'events'
        with patch.object(receipts,'LOG',lead),patch.object(receipts,'BOOKINGS',booking),patch.object(v,'FEED',feed):
            self.assertFalse(receipts.snapshot(NOW)['available'])
            lead.write_text((stamp+'|enquiry_received|confidential@example.com\n')*2+stamp+'|demo_open|secret\ninvalid\n')
            self.assertTrue(receipts.confirm('DEMO-1234'))
            self.assertFalse(receipts.confirm('DEMO-1234'))
            import os
            f=next(booking.iterdir())
            os.utime(f,(NOW,NOW))
            payload=receipts.snapshot(NOW)
            feed.write_text(json.dumps(dict(payload,heartbeat=NOW)))
            self.assertNotIn('confidential',feed.read_text())
            self.m.poll(NOW)
            self.m.feed=None
            self.m.poll(NOW+5)
            self.assertEqual(len(self.messages()),2)
            self.assertEqual(self.s.totals(reports.window(NOW))['enquiry'],2)
            self.assertEqual(self.s.totals(reports.window(NOW))['booking'],1)
            self.s.receipt(NOW-14400,'enquiry',10)
            self.assertEqual(len(self.messages()),2)
            self.assertNotIn('confidential',''.join(self.s.db.iterdump()))
            self.assertTrue(any('booking confirmed' in line for line in self.messages()))
            self.assertTrue(any('request received' in line for line in self.messages()))
    def test_nine_pm_and_restart(self):
        self.s.schedule(epoch(21)-1)
        self.assertFalse(self.messages())
        self.s.add(reports.window(epoch(21)-1),'visits')
        self.s.add(reports.window(epoch(21)),'visits',10)
        self.s.schedule(epoch(21))
        self.assertIn('Likely visits: 1\n',self.messages()[0])
        self.assertIn('Partial period',self.messages()[0])
        again=reports.Store(self.db,epoch(21)+20)
        again.schedule(epoch(21)+21)
        again.db.close()
        self.assertEqual(len(self.messages()),1)
    def test_weekly(self):
        s=reports.Store(':memory:',epoch(5))
        self.addCleanup(s.db.close)
        for day in range(6,21):
            end=dt.date(2026,12,day)
            s.add(end,'geo:IE',1 if day<=13 else 2)
            s.schedule(epoch(day))
        msgs=[r[0] for r in s.db.execute('SELECT text FROM queue WHERE text LIKE "%Weekly%"')]
        self.assertEqual(len(msgs),3)
        self.assertIn('Ireland 14 (+7)',msgs[-1])
        self.assertIn('Awaiting',msgs[1])
        self.assertNotIn('Awaiting',msgs[-1])
    def test_retries(self):
        self.s.enqueue('visit',2)
        self.s.enqueue('lead',0)
        with patch('builtins.print'):
            self.s.dispatch(NOW,MagicMock(side_effect=RuntimeError('secret')))
        result=[]
        self.s.dispatch(NOW+1,result.append)
        self.s.dispatch(NOW+12,result.append)
        self.assertEqual(result,['visit','lead'])
        self.assertEqual(self.messages(),[])
    def test_idle_and_rotate(self):
        log=self.folder/'nginx'
        log.write_text('historical\n')
        gen=v.follow(log)
        with patch.object(v.time,'sleep'):
            self.assertIsNone(next(gen))
            with log.open('a') as f:f.write('first\n')
            self.assertEqual(next(gen),'first\n')
            log.rename(log.with_suffix('.old'))
            log.write_text('second\n')
            self.assertIsNone(next(gen))
            self.assertEqual(next(gen),'second\n')
            gen.close()
    def test_durable_queue(self):
        self.s.enqueue('before restart',0)
        self.s.db.commit()
        worker=reports.Store.sender(self.db)
        worker.dispatch(NOW,lambda msg:self.assertEqual(msg,'before restart'))
        worker.db.close()
        self.assertFalse(self.messages())
    def test_city_download(self):
        path=self.folder/'city-2026-12.mmdb'
        payload=io.BytesIO(gzip.compress(b'data'))
        payload.geturl=lambda:'https://download.db-ip.com/free/mock.gz'
        with patch.object(geo.urllib.request,'urlopen',return_value=payload),patch.object(geo,'open_reader') as read:
            read.return_value.__enter__.return_value.get.return_value={'country':{'iso_code':'IE'}}
            geo.download(path,'2026-12')
            self.assertEqual(path.read_bytes(),b'data')
        with patch.object(geo.urllib.request,'urlopen',side_effect=OSError):
            with self.assertRaises(OSError):geo.download(path,'2026-12')
            self.assertEqual(path.read_bytes(),b'data')
