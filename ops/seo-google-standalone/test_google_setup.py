import importlib.util
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('config', Path(__file__).with_name('configure-google.py'))
cfg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cfg)
CLIENT = '123-visitor.apps.googleusercontent.com'
PREVIOUS = b'# Initial\nVTAB_VISITOR_MICROSOFT_ID=existing\n'


class SetupTests(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.file = Path(tmp.name) / 'providers.env'
        self.file.write_bytes(PREVIOUS)
        self.empty = {'google': '', 'microsoft': 'existing', 'topics': []}
        self.active = dict(self.empty, google=CLIENT)
        self.restart = self.enterContext(patch.object(cfg, 'restart'))
        self.request = self.enterContext(patch.object(cfg, 'request'))
        self.enterContext(patch('builtins.print'))

    def test_activation(self):
        self.request.side_effect = [cfg.json.dumps(self.empty), cfg.json.dumps(self.active),
            CLIENT+' https://accounts.google.com/gsi/client', 'auth/start']
        cfg.activate(self.file, CLIENT)
        self.assertEqual(self.file.read_bytes(), PREVIOUS+(cfg.VAR+'='+CLIENT+'\n').encode())
        self.assertEqual(self.file.stat().st_mode & 0o777, 0o600)
        self.restart.assert_called_once()
        self.assertEqual([c.args[0] for c in self.request.call_args_list],
            ['consult/options','consult/options','consult/google',''])

    def test_invalid_input(self):
        for v in ('', 'G-ABCD', 'GOCSPX-example', CLIENT+'\nOTHER=1', 'test@example.org'):
            with self.assertRaises(ValueError):
                cfg.activate(self.file, v)
        self.assertEqual(self.file.read_bytes(), PREVIOUS)
        self.request.assert_not_called()

    def test_restore_if_not_enabled(self):
        self.request.return_value = cfg.json.dumps(self.empty)
        with self.assertRaises(RuntimeError):
            cfg.activate(self.file, CLIENT)
        self.assertEqual(self.file.read_bytes(), PREVIOUS)
        self.assertEqual(self.restart.call_count, 2)

    def test_rollback_on_popup_failure(self):
        self.request.side_effect = [cfg.json.dumps(self.empty), cfg.json.dumps(self.active), 'invalid',
            cfg.json.dumps(self.empty)]
        with self.assertRaises(RuntimeError):
            cfg.activate(self.file, CLIENT)
        self.assertEqual(self.file.read_bytes(), PREVIOUS)
        self.assertEqual(self.restart.call_count, 2)

    def test_protect_existing_client(self):
        self.request.return_value = cfg.json.dumps(self.active)
        with self.assertRaises(RuntimeError):
            cfg.activate(self.file, '999-other.apps.googleusercontent.com')
        self.restart.assert_not_called()
        self.assertEqual(self.file.read_bytes(), PREVIOUS)
