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


MS = '11111111-2222-3333-4444-555555555555'
MS_PAGE = (MS + ' https://login.microsoftonline.com/organizations/oauth2/v2.0/ '
           'https://graph.microsoft.com/oidc/userinfo code_challenge_method S256')
GOOGLE_PAGE = CLIENT+' https://accounts.google.com/gsi/client'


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
            CLIENT+' https://accounts.google.com/gsi/client', MS_PAGE+' existing', 'auth/start']
        cfg.activate(self.file, CLIENT)
        self.assertEqual(self.file.read_bytes(), PREVIOUS+(cfg.VARS['google']+'='+CLIENT+'\n').encode())
        self.assertEqual(self.file.stat().st_mode & 0o777, 0o600)
        self.restart.assert_called_once()
        self.assertEqual([c.args[0] for c in self.request.call_args_list],
            ['consult/options','consult/options','consult/google','consult/microsoft',''])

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

    def test_enable_microsoft_preserves_google_and_checks_both_pages(self):
        existing = ('VTAB_VISITOR_GOOGLE_ID='+CLIENT+'\n# VTAB_VISITOR_MICROSOFT_ID=\n').encode()
        self.file.write_bytes(existing)
        old = dict(self.active, microsoft='')
        new = dict(self.active, microsoft=MS)
        self.request.side_effect = [cfg.json.dumps(old), cfg.json.dumps(new), MS_PAGE, GOOGLE_PAGE, 'auth/start']
        cfg.activate(self.file, MS, 'microsoft')
        self.assertEqual(self.file.read_bytes(),existing+('VTAB_VISITOR_MICROSOFT_ID='+MS+'\n').encode())
        self.assertEqual([call.args[0] for call in self.request.call_args_list],
            ['consult/options','consult/options','consult/microsoft','consult/google',''])
        self.restart.assert_called_once()
        self.restart.reset_mock()
        self.request.side_effect = [cfg.json.dumps(new), cfg.json.dumps(new), MS_PAGE, GOOGLE_PAGE, 'auth/start']
        cfg.activate(self.file, MS, 'microsoft')
        self.restart.assert_not_called()

    def test_microsoft_bad_id_refused_before_restart(self):
        for value in ('','00000000-0000-0000-0000-000000000000',CLIENT,MS+'\nX=bad','client-secret'):
            with self.assertRaises(ValueError):
                cfg.activate(self.file, value, 'microsoft')
        self.restart.assert_not_called()
        self.request.assert_not_called()

    def test_microsoft_rollback_if_google_missing_or_page_broken(self):
        old = cfg.json.dumps(dict(self.active, microsoft=''))
        new = cfg.json.dumps(dict(self.active, microsoft=MS))
        for after in ([cfg.json.dumps(dict(self.empty,microsoft=MS))], [new,MS_PAGE,'broken'], [new,'broken'],
                      [new,MS_PAGE,GOOGLE_PAGE,'invalid']):
            self.request.side_effect = [old,*after,old]
            self.restart.reset_mock()
            with self.assertRaises(RuntimeError):
                cfg.activate(self.file, MS, 'microsoft')
            self.assertEqual(self.file.read_bytes(), PREVIOUS)
            self.assertEqual(self.restart.call_count, 2)
