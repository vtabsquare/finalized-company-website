import io
import hashlib
import tempfile
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch
import urllib.error
import location_db as geo

class Reader:
    def __init__(self,path):
        self.source=path.read_bytes()
        if self.source not in (b'4',b'6',b'dbip'):
            raise ValueError('invalid')
    def get(self,ip):
        if self.source==b'dbip':
            return {'country':{'iso_code':'GB'},'city':{'names':{'en':'London'}}}
        if (':' in ip)==(self.source==b'6'):
            return {'country_code':'IE','city':'Dublin'}
    def close(self):
        pass
    def __enter__(self):
        return self
    def __exit__(self,*args):
        self.close()

class GeoTests(TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder=Path(tmp.name)
        self.main=self.folder/'city-2026-12.mmdb'
        for name,value in [('open_reader',Reader),('dates',lambda:('2026-12','2026-11'))]:
            stub=patch.object(geo,name,value)
            stub.start()
            self.addCleanup(stub.stop)
    def test_split_download(self):
        def source(url):
            if not url.startswith(geo.RELEASES):
                raise urllib.error.HTTPError(url,403,'private',{},None)
            body=b'4' if 'ipv4' in url else b'6'
            if url.endswith('.sha256'):
                return io.BytesIO(hashlib.sha256(body).hexdigest().encode()+b'  file.mmdb')
            return io.BytesIO(body)
        with patch.object(geo,'fetch',side_effect=source),patch('builtins.print') as log:
            self.assertEqual(set(geo.refresh(self.folder)),{4,6})
            self.assertIn('HTTP 403',str(log.call_args_list))
            self.assertNotIn('private',str(log.call_args_list))
        with patch.object(geo,'fetch') as network:
            geo.refresh(self.folder)
            network.assert_not_called()
        loc=geo.Location(self.folder)
        for ip in ('8.8.8.8','::ffff:8.8.8.8','2606:4700:4700::1111'):
            self.assertEqual(loc(ip),('IE','Dublin, Ireland'))
    def test_keep_on_failure(self):
        self.main.write_bytes(b'dbip')
        with self.assertRaisesRegex(geo.InvalidData,'checksum mismatch'):
            geo.save(io.BytesIO(b'4'),self.main,4,'f'*64)
        self.assertEqual(self.main.read_bytes(),b'dbip')
        self.assertFalse(self.main.with_suffix('.part').exists())
        with patch.object(geo,'fetch') as network:
            geo.refresh(self.folder)
            network.assert_not_called()
        self.assertEqual(geo.Location(self.folder)('8.8.8.8'),('GB','London, United Kingdom'))
    def test_partial(self):
        (self.folder/'city-2026-12-v4.mmdb').write_bytes(b'4')
        with patch.object(geo,'fetch',side_effect=TimeoutError), patch('builtins.print'):
            self.assertEqual(set(geo.refresh(self.folder)),{4})
        self.assertEqual(geo.Location(self.folder)('2606:4700:4700::1111')[0],'??')
    def test_no_valid_database(self):
        with patch.object(geo,'fetch',side_effect=TimeoutError), patch('builtins.print'),self.assertRaises(geo.InvalidData):
            geo.refresh(self.folder)
    def test_keep_old_on_network_failure(self):
        prior=self.folder/'city-2026-10.mmdb'
        prior.write_bytes(b'dbip')
        with patch.object(geo,'fetch',side_effect=TimeoutError), patch('builtins.print'):
            self.assertEqual(geo.refresh(self.folder),{4:prior,6:prior})
        self.assertTrue(prior.exists())
    def test_replace_corrupt(self):
        self.main.write_bytes(b'corrupt')
        with patch.object(geo,'download',side_effect=lambda path,month:path.write_bytes(b'dbip')),patch('builtins.print'):
            self.assertEqual(set(geo.refresh(self.folder)),{4,6})
