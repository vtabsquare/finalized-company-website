import datetime as dt
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import telegram as t

NOW=dt.datetime(2026,12,21,13,30,tzinfo=dt.timezone.utc).timestamp()

def row(path='/',ua='Mozilla/5.0 (iPhone)',ref='https://www.google.com/search?q=confidential',status=200):
    return f'192.0.2.150 - - [21/Dec/2026:13:30:00 +0000] "GET {path} HTTP/2.0" {status} 4200 "{ref}" "{ua}"'

def update(code='ABC',kind='private',ident=12):
    return {'message':{'text':code,'date':1000,'from':{'id':ident},'chat':{'id':ident,'type':kind}}}

class Tests(unittest.TestCase):
    def setUp(self):
        self.f=t.Filter(['/','/services'])
    def test_pairing(self):
        self.assertEqual(t.private_match([update('BAD'),update(kind='group'),update()], 'ABC',1000),12)
        self.assertIsNone(t.private_match([update()], 'ABC',2000))
        self.assertIsNone(t.private_match([update(kind='group')],'ABC',1000))
        with self.assertRaises(t.Stop):t.private_match([update(),update(ident=99)],'ABC',1000)
    def test_confirm(self):
        def call(token,method,**params):
            return {'getMe':{'username':'test_bot'},'getWebhookInfo':{},'getUpdates':[update('VTAB-ABC')],'sendMessage':{}}[method]
        with patch.object(t,'call',call),patch.object(t.time,'time',return_value=1000),patch.object(t.sys.stdin,'isatty',return_value=True),patch.object(t.getpass,'getpass',return_value='123456:'+'a'*35),patch.object(t.secrets,'token_hex',return_value='abc'),patch.object(t.secrets,'randbelow',return_value=654321),patch('builtins.input',side_effect=['000000','754321']),patch('builtins.print'):
            with self.assertRaises(t.Stop): t.pair()
            self.assertEqual(t.pair()['chat'],12)
    def test_no_data(self):
        m=self.f.parse(row('/services?email=test@example.com'),NOW)
        self.assertIn('07:00 PM IST',m)
        self.assertIn('Google',m)
        self.assertIn('/services',m)
        for bad in ['confidential','192.0.2','Mozilla','example.com','?email','iPhone']:
            self.assertNotIn(bad,m)
    def test_ignored(self):
        for item in [row('/admin'),row('/seo-intelligence/'),row('/logo.png'),row('/',status=404),row(ua='Mozilla/5.0 Googlebot'),row(ua='curl'),'invalid']:
            self.assertIsNone(self.f.parse(item,NOW))
        self.assertIsNone(self.f.parse(row(),NOW+1000))
    def test_session(self):
        self.assertTrue(self.f.parse(row(),NOW))
        self.assertIsNone(self.f.parse(row('/services'),NOW+45))
        self.assertIn('Demo form opened',self.f.parse(row('/__vt_event/demo_open'),NOW+46))
        self.assertIsNone(self.f.parse(row('/__vt_event/demo_open'),NOW+47))
        self.assertTrue(self.f.parse(row().replace('13:30:00','14:05:00'),NOW+2100))
    def test_log_rotation(self):
        with tempfile.TemporaryDirectory() as d,patch.object(t,'LOG',Path(d)/'access.log'):
            t.LOG.write_text('history\n')
            def more(_):
                with t.LOG.open('a') as f:f.write('fresh\n')
            def rotate(_):
                t.LOG.rename(t.LOG.with_suffix('.old'))
                t.LOG.write_text('rotated\n')
            lines=t.follow()
            with patch.object(t.time,'sleep',more):self.assertEqual(next(lines).strip(),'fresh')
            with patch.object(t.time,'sleep',rotate):self.assertEqual(next(lines).strip(),'rotated')
            lines.close()
    def test_service_and_rollback(self):
        for failed in [True,False]:
            with tempfile.TemporaryDirectory() as d,patch.object(t,'BASE',Path(d)/'bin'),patch.object(t,'CONFIG',Path(d)/'etc'/'private.json'),patch.object(t,'UNIT',Path(d)/'unit'),patch.object(t,'ctl'),patch.object(t.subprocess,'run'),patch.object(t.subprocess,'check_output',return_value=b'1' if failed else b'0'),patch.object(t.time,'sleep'):
                if failed:
                    with self.assertRaises(t.Stop):t.install({'token':'sample'})
                    self.assertFalse(t.CONFIG.exists() or t.UNIT.exists() or t.BASE.exists())
                else:
                    t.install({'token':'sample'})
                    self.assertEqual(t.CONFIG.stat().st_mode & 0o777,0o600)
                    self.assertNotIn('sample',t.UNIT.read_text())
                    self.assertIn('DynamicUser=yes',t.UNIT.read_text())

if __name__=='__main__':
    unittest.main()
