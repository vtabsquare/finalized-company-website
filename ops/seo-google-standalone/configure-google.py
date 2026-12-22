"""Set one public visitor client ID. Defaults to Google for existing deployments."""
import argparse
import fcntl
import getpass
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
import time
import urllib.request

ORIGIN = 'https://www.vtabsquare.com'
ROOT = ORIGIN + '/seo-intelligence/'
PROVIDERS = Path('/etc/vtab-lead-intelligence/providers.env')
SERVICE = 'vtab-seo-google.service'
VARS = {'google':'VTAB_VISITOR_GOOGLE_ID', 'microsoft':'VTAB_VISITOR_MICROSOFT_ID'}
CLIENT = re.compile(r'[0-9]+(?:-[a-zA-Z0-9_-]+)?\.apps\.googleusercontent\.com')


MICROSOFT = re.compile(r'[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}', re.I)


def settings(content, client, provider='google'):
    var = VARS[provider]
    if provider == 'microsoft':
        if not MICROSOFT.fullmatch(client) or not int(client.replace('-', ''), 16):
            raise ValueError('Use the public Application (client) ID from the Microsoft Entra app overview.')
    elif not CLIENT.fullmatch(client) or len(client) > 255:
        raise ValueError('Enter the public Google OAuth web client ID ending in .apps.googleusercontent.com.')
    lines = content.splitlines()
    lines = [s for s in lines if not re.match(r'^\s*' + var + r'\s*=', s)]
    return '\n'.join(lines + [var + '=' + client]) + '\n'


def replace(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
        try:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
            os.replace(tmp, path)
        finally:
            tmp.unlink(missing_ok=True)


class Direct(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def request(route, post=False):
    headers = {'Cache-Control': 'no-store'}
    if post:
        headers.update({'Origin': ORIGIN, 'X-Vtab-Consult': '1', 'Content-Type': 'application/json'})
    req = urllib.request.Request(ROOT + route, data=b'{}' if post else None, headers=headers)
    with urllib.request.build_opener(Direct).open(req, timeout=10) as response:
        return response.read(65536).decode('utf-8')


def options():
    values = json.loads(request('consult/options', True))
    if not isinstance(values.get('topics'), list) or any(not isinstance(values.get(k), str) for k in VARS):
        raise RuntimeError('Unexpected public consultation response.')
    return values


def restart():
    subprocess.run(['systemctl', 'restart', SERVICE], timeout=60, check=True)
    for _ in range(12):
        time.sleep(1)
        try:
            if json.loads(request('health')).get('status') == 'ok':
                return
        except (OSError, ValueError):
            pass
    raise RuntimeError('The dashboard did not become ready.')


def check_popup(provider, client):
    page = request('consult/' + provider)
    required = (['https://accounts.google.com/gsi/client'] if provider == 'google' else
                ['https://login.microsoftonline.com/organizations/oauth2/v2.0/',
                 'https://graph.microsoft.com/oidc/userinfo', 'code_challenge_method', 'S256'])
    if client not in page or any(term not in page for term in required):
        raise RuntimeError(provider.title() + ' prefill page check failed.')


def activate(path, client, provider='google'):
    other = 'google' if provider == 'microsoft' else 'microsoft'
    original = path.read_bytes()
    updated = settings(original.decode('utf-8'), client, provider).encode('utf-8')
    before = options()
    if before[provider] and before[provider] != client:
        raise RuntimeError('Another visitor client is already active. No settings changed.')
    changed = before[provider] != client
    try:
        if changed:
            replace(path, updated)
            restart()
        current = options()
        if current[provider] != client or current[other] != before[other]:
            raise RuntimeError('Visitor configuration check failed. Use a separate web client from Admin login.')
        check_popup(provider, client)
        if before[other]:
            check_popup(other, before[other])
        if 'auth/start' not in request(''):
            raise RuntimeError('Admin login page check failed.')
    except BaseException:
        if changed:
            try:
                replace(path, original)
                restart()
                restored = options()
                if any(restored[k] != before[k] for k in VARS):
                    raise RuntimeError()
                print('Restored previous provider settings and verified dashboard health.')
            except BaseException as exc:
                raise RuntimeError('Recovery incomplete. Check the provider settings and dashboard service.') from exc
        raise
    print('VTAB ' + provider.upper() + ' VISITOR PREFILL CONFIGURED')
    print('Open Free consultation and choose Fill with ' + provider.title() + '. Verify the fields without submitting.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--microsoft', action='store_true', help='Configure Microsoft work and school account autofill.')
    provider = 'microsoft' if parser.parse_args().microsoft else 'google'
    if os.geteuid() != 0:
        raise RuntimeError('Run on the V3 host as root.')
    if PROVIDERS.parent.is_symlink() or PROVIDERS.is_symlink() or not PROVIDERS.is_file():
        raise RuntimeError('Expected the installed V3 provider configuration.')
    for path in (PROVIDERS.parent, PROVIDERS):
        info = path.stat()
        if info.st_uid != 0 or stat.S_IMODE(info.st_mode) & 0o077:
            raise RuntimeError('Check ownership and permissions on the V3 configuration.')
    with open('/run/vtab-visitor-upgrade.lock', 'a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        client = getpass.getpass('Paste the public ' + provider.title() + ' visitor client ID (hidden), then press Enter: ').strip()
        activate(PROVIDERS, client, provider)


if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, ValueError, OSError, subprocess.SubprocessError, KeyboardInterrupt, EOFError) as exc:
        sys.exit('Setup stopped. ' + (str(exc) if type(exc) in (RuntimeError, ValueError) else type(exc).__name__))
