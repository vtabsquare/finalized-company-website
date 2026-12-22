"""Set only the visitor web client ID on an installed VTAB V3 server."""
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
VAR = 'VTAB_VISITOR_GOOGLE_ID'
CLIENT = re.compile(r'[0-9]+(?:-[a-zA-Z0-9_-]+)?\.apps\.googleusercontent\.com')


def settings(content, client):
    if not CLIENT.fullmatch(client) or len(client) > 255:
        raise ValueError('Enter the public Google OAuth web client ID ending in .apps.googleusercontent.com.')
    lines = content.splitlines()
    lines = [s for s in lines if not re.match(r'^\s*' + VAR + r'\s*=', s)]
    return '\n'.join(lines + [VAR + '=' + client]) + '\n'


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
    if not isinstance(values.get('topics'), list) or not isinstance(values.get('google'), str):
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


def activate(path, client):
    original = path.read_bytes()
    updated = settings(original.decode('utf-8'), client).encode('utf-8')
    before = options()
    if before['google'] and before['google'] != client:
        raise RuntimeError('Another visitor client is already active. No settings changed.')
    changed = before['google'] != client
    try:
        if changed:
            replace(path, updated)
            restart()
        current = options()
        if current['google'] != client or current.get('microsoft') != before.get('microsoft'):
            raise RuntimeError('Visitor configuration check failed. Use a separate web client from Admin login.')
        page = request('consult/google')
        if client not in page or 'https://accounts.google.com/gsi/client' not in page:
            raise RuntimeError('Google prefill page check failed.')
        if 'auth/start' not in request(''):
            raise RuntimeError('Admin login page check failed.')
    except BaseException:
        if changed:
            try:
                replace(path, original)
                restart()
                if options()['google'] != before['google']:
                    raise RuntimeError()
                print('Restored previous provider settings and verified dashboard health.')
            except BaseException as exc:
                raise RuntimeError('Recovery incomplete. Check the provider settings and dashboard service.') from exc
        raise
    print('VTAB GOOGLE VISITOR PREFILL CONFIGURED')
    print('Open Free consultation and choose Fill with Google. Verify the fields without submitting.')


def main():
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
        client = getpass.getpass('Paste the public Google visitor client ID (hidden), then press Enter: ').strip()
        activate(PROVIDERS, client)


if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, ValueError, OSError, subprocess.SubprocessError, KeyboardInterrupt, EOFError) as exc:
        sys.exit('Setup stopped. ' + (str(exc) if type(exc) in (RuntimeError, ValueError) else type(exc).__name__))
