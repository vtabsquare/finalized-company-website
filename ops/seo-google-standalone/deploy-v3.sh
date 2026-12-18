#!/usr/bin/env bash
# Install only the pinned International SEO module and dashboard worker.
set -Eeuo pipefail
test "$EUID" -eq 0 || { echo 'Run as root'; exit 1; }
COMMIT="${1:?Pass the reviewed release commit SHA}"
[[ "$COMMIT" =~ ^[a-f0-9]{40}$ ]] || { echo 'Expected exact commit SHA'; exit 1; }
REPO=/var/www/vtabsquare-company-website
LIVE=/opt/vtab-seo-google
SERVICE=vtab-seo-google
STAGE=$(mktemp -d /tmp/vtab-seo-v3.XXXXXX)
BACKUP=''
changed=0
finish(){
  rc=$?
  trap - EXIT
  if ((rc!=0 && changed)); then
    echo 'Deployment failed; restoring previous dashboard...'
    systemctl stop "$SERVICE" || true
    cp -a -- "$BACKUP/worker.mjs" "$LIVE/worker.mjs" || echo 'RESTORE FAILED: use the retained backup.'
    rm -f -- "$LIVE/international.mjs"
    systemctl start "$SERVICE" || true
    echo "Backup retained: $BACKUP"
  fi
  rm -rf -- "$STAGE"
  exit "$rc"
}
trap finish EXIT
cd "$REPO"
git fetch --no-tags origin main
git merge-base --is-ancestor "$COMMIT" FETCH_HEAD
for file in server.mjs worker.mjs intelligence.mjs international.mjs server.test.mjs growth.test.mjs intelligence.test.mjs international.test.mjs; do
  git show "$COMMIT:ops/seo-google-standalone/$file" > "$STAGE/$file"
done
for file in server worker intelligence international; do node --check "$STAGE/$file.mjs"; done
node --test "$STAGE/"*.test.mjs
echo 'Checking installed V2 baseline...'
test ! -e "$LIVE/international.mjs" && test ! -L "$LIVE/international.mjs" || { echo 'STOP: international module already installed; no changes made'; exit 1; }
for file in server worker intelligence; do test -f "$LIVE/$file.mjs" && test ! -L "$LIVE/$file.mjs"; done
(cd "$LIVE"; sha256sum -c <<'HASH'
fe2d0ba972b1bd4e8d2a36aadff529928d74aab940e010b43eb2c9775cba3f25  server.mjs
7198704e419055f321be151eb8d77a47933e13d6651e8643f198c5d2895dc21e  worker.mjs
0e9e9f8c476b0a1cc8b7c06b82b73b1631ce9c3219182eb323b23fb6ec5230c1  intelligence.mjs
HASH
) || { echo 'STOP: installed dashboard differs from V2; no files changed'; exit 1; }
systemctl is-active "$SERVICE"
BACKUP=$(mktemp -d /root/vtab-seo-v3-backup.XXXXXX)
chmod 700 "$BACKUP"
cp -a -- "$LIVE/worker.mjs" "$BACKUP/"
changed=1
systemctl stop "$SERVICE"
install -m 0644 "$STAGE/international.mjs" "$LIVE/international.mjs"
install -m 0644 "$STAGE/worker.mjs" "$LIVE/worker.mjs"
systemctl start "$SERVICE"
sleep 3
systemctl is-active "$SERVICE"
curl -fsS --max-time 20 https://www.vtabsquare.com/seo-intelligence/health
echo
PAGE=$(curl -fsS --max-time 20 https://www.vtabsquare.com/seo-intelligence/)
grep -Fq 'href="/seo-intelligence/auth/start"' <<< "$PAGE"
STATUS=$(curl -sS -o /dev/null --max-time 20 -w '%{http_code}' -X POST -H 'Content-Type: application/json' -H 'X-Vtab-Request: 1' -H 'Origin: https://www.vtabsquare.com' -d '{"market":"irl","days":28}' https://www.vtabsquare.com/seo-intelligence/api/v3/international)
test "$STATUS" = 401
curl -fsS --max-time 20 -o /dev/null -w 'Homepage: HTTP %{http_code}\n' https://www.vtabsquare.com/
curl -fsS --max-time 20 -o /dev/null -w 'Sitemap: HTTP %{http_code}\n' https://www.vtabsquare.com/sitemap.xml
changed=0
echo 'GLOBAL ORGANIC SEO V3 DEPLOYMENT SUCCESSFUL'
echo "Backup: $BACKUP"
echo 'Login again, open International SEO, select Ireland, then Refresh market.'
