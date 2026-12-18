#!/usr/bin/env bash
# Targeted International SEO report repair, from pinned V3.0 baseline.
set -Eeuo pipefail
test "$EUID" -eq 0 || { echo 'Run as root'; exit 1; }
COMMIT="${1:?Pass the reviewed release commit SHA}"
[[ "$COMMIT" =~ ^[a-f0-9]{40}$ ]] || { echo 'Expected exact commit SHA'; exit 1; }
REPO=/var/www/vtabsquare-company-website
LIVE=/opt/vtab-seo-google
SERVICE=vtab-seo-google
STAGE=$(mktemp -d /tmp/vtab-seo-v31.XXXXXX)
BACKUP=''
changed=0
finish(){
  rc=$?
  trap - EXIT
  if ((rc!=0 && changed)); then
    echo 'Deployment failed; restoring previous international module...'
    systemctl stop "$SERVICE" || true
    cp -a -- "$BACKUP/international.mjs" "$LIVE/international.mjs" || echo 'RESTORE FAILED: use the retained backup.'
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
echo 'Checking installed V3 baseline...'
for file in server worker intelligence international; do test -f "$LIVE/$file.mjs" && test ! -L "$LIVE/$file.mjs"; done
(cd "$LIVE"; sha256sum -c <<'HASH'
fe2d0ba972b1bd4e8d2a36aadff529928d74aab940e010b43eb2c9775cba3f25  server.mjs
ef7721cdc2113a59e0d22b36494d6c4f99e810a237c6d5595457b67fef2c96ed  worker.mjs
0e9e9f8c476b0a1cc8b7c06b82b73b1631ce9c3219182eb323b23fb6ec5230c1  intelligence.mjs
2a4918ad968e7b130224cd39de589dd677a83a3991b07399065a6548287260b9  international.mjs
HASH
) || { echo 'STOP: installed dashboard differs from V3; no files changed'; exit 1; }
systemctl is-active "$SERVICE"
BACKUP=$(mktemp -d /root/vtab-seo-v31-backup.XXXXXX)
chmod 700 "$BACKUP"
cp -a -- "$LIVE/international.mjs" "$BACKUP/"
changed=1
systemctl stop "$SERVICE"
install -m 0644 "$STAGE/international.mjs" "$LIVE/international.mjs"
systemctl start "$SERVICE"
sleep 3
systemctl is-active "$SERVICE"
curl -fsS --max-time 20 https://www.vtabsquare.com/seo-intelligence/health
echo
PAGE=$(curl -fsS --max-time 20 https://www.vtabsquare.com/seo-intelligence/)
grep -Fq 'href="/seo-intelligence/auth/start"' <<< "$PAGE"
STATUS=$(curl -sS -o /dev/null --max-time 20 -w '%{http_code}' -X POST -H 'Content-Type: application/json' -H 'X-Vtab-Request: 1' -H 'Origin: https://www.vtabsquare.com' -d '{"market":"irl","days":90}' https://www.vtabsquare.com/seo-intelligence/api/v3/international)
test "$STATUS" = 401
curl -fsS --max-time 20 -o /dev/null -w 'Homepage: HTTP %{http_code}\n' https://www.vtabsquare.com/
curl -fsS --max-time 20 -o /dev/null -w 'Sitemap: HTTP %{http_code}\n' https://www.vtabsquare.com/sitemap.xml
changed=0
echo 'INTERNATIONAL SEO REPORT V3.1 DEPLOYMENT SUCCESSFUL'
echo "Backup: $BACKUP"
echo 'Login again, open International SEO, choose Ireland / Last 90 days and Refresh market.'
