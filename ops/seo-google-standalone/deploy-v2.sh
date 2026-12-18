#!/usr/bin/env bash
# Deploy the pinned SEO Intelligence 2.0 source only; do not touch the public website.
set -Eeuo pipefail
test "$EUID" -eq 0 || { echo "Run as root"; exit 1; }
COMMIT="${1:?Pass the reviewed release commit SHA}"
[[ "$COMMIT" =~ ^[a-f0-9]{40}$ ]] || { echo "Expected an exact commit SHA"; exit 1; }
REPO=/var/www/vtabsquare-company-website
LIVE=/opt/vtab-seo-google
SERVICE=vtab-seo-google
DROP=/etc/systemd/system/vtab-seo-google.service.d/70-intelligence-v2.conf
STAGE=$(mktemp -d /tmp/vtab-seo-v2.XXXXXX)
BACKUP=''
changed=0
finish(){
  rc=$?
  trap - EXIT
  if ((rc!=0&&changed)); then
    echo "Deployment checks failed; restoring SEO dashboard backup..."
    systemctl stop "$SERVICE" || true
    cp -a "$BACKUP/server.mjs" "$BACKUP/worker.mjs" "$LIVE/"
    rm -f "$LIVE/intelligence.mjs"
    if [[ -f "$BACKUP/dropin.conf" ]]; then cp -a "$BACKUP/dropin.conf" "$DROP"; else rm -f "$DROP"; fi
    systemctl daemon-reload || true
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
for file in server.mjs worker.mjs intelligence.mjs server.test.mjs growth.test.mjs intelligence.test.mjs; do
  git show "$COMMIT:ops/seo-google-standalone/$file" > "$STAGE/$file"
done
node --check "$STAGE/server.mjs"
node --check "$STAGE/worker.mjs"
node --check "$STAGE/intelligence.mjs"
node --test "$STAGE/"*.test.mjs
test -f "$LIVE/server.mjs" && test -f "$LIVE/worker.mjs"
serverHash=$(sha256sum "$LIVE/server.mjs" | awk '{print $1}')
workerHash=$(sha256sum "$LIVE/worker.mjs" | awk '{print $1}')
if [[ "$serverHash" != c19ed59080e5620743ff1529238e754aca2519ac4b0b52d8c5069521b493babf && "$serverHash" != c81f71aada16b7438c4d81881e0096824eafa592d71107a79bf575066745999a ]]; then
  echo "STOP: unexpected installed server version; do not overwrite. SHA: $serverHash"; exit 1
fi
if [[ "$workerHash" != 447b7d0921b2bdf3204f1158ee1faf1f2c3339fb014691bc66779a478b1e7e61 || -e "$LIVE/intelligence.mjs" || -e "$DROP" ]]; then
  echo "STOP: existing worker or V2 configuration differs; do not overwrite. SHA: $workerHash"; exit 1
fi
BACKUP=$(mktemp -d /root/vtab-seo-v2-backup.XXXXXX)
chmod 700 "$BACKUP"
cp -a "$LIVE/server.mjs" "$LIVE/worker.mjs" "$BACKUP/"
mkdir -p "$(dirname "$DROP")"
if [[ -f "$DROP" ]]; then cp -a "$DROP" "$BACKUP/dropin.conf"; fi
echo "Installing verified dashboard code..."
changed=1
systemctl stop "$SERVICE"
for file in server.mjs worker.mjs intelligence.mjs; do
  install -m 0644 "$STAGE/$file" "$LIVE/$file"
done
cat > "$DROP" <<'CONF'
[Service]
StateDirectory=vtab-seo-intelligence
StateDirectoryMode=0700
Environment=SEO_STATE_DIR=/var/lib/vtab-seo-intelligence
Environment=SEO_SCHEDULE=1
CONF
chmod 0644 "$DROP"
systemctl daemon-reload
systemctl start "$SERVICE"
sleep 3
systemctl is-active "$SERVICE"
curl -fsS --max-time 20 https://www.vtabsquare.com/seo-intelligence/health
echo
PAGE=$(curl -fsS --max-time 20 https://www.vtabsquare.com/seo-intelligence/)
grep -Fq 'href="/seo-intelligence/auth/start"' <<< "$PAGE"
STATUS=$(curl -sS -o /dev/null --max-time 20 -w '%{http_code}' https://www.vtabsquare.com/seo-intelligence/api/v2/history)
test "$STATUS" = 401
curl -fsS --max-time 20 -o /dev/null -w 'Homepage: HTTP %{http_code}\n' https://www.vtabsquare.com/
curl -fsS --max-time 20 -o /dev/null -w 'Sitemap: HTTP %{http_code}\n' https://www.vtabsquare.com/sitemap.xml
changed=0
echo "SEO INTELLIGENCE 2.0 DEPLOYMENT SUCCESSFUL"
echo "Backup: $BACKUP"
echo "Login again, visit Realtime analytics, Growth intelligence, Lead funnel, Reports & alerts."
