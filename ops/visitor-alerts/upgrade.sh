#!/bin/bash
# Run with the reviewed full commit as $1, from the production host.
set -Eeuo pipefail
[[ $EUID == 0 && ${1:-} =~ ^[0-9a-f]{40}$ ]] || { echo 'Run as root with exact commit'; exit 1; }
REV=$1
REPO=/var/www/vtabsquare-company-website
DIST=$REPO/dist
BASE=/opt/vtab-visitor-alerts
SERVICE=vtab-visitor-alerts.service
RECEIPTS=vtab-receipts.service
UNITS=/etc/systemd/system
OVERRIDE=$UNITS/$SERVICE.d/90-vtab-v2.conf
V2=$BASE/v2
cd "$REPO"
exec 9>/run/vtab-visitor-upgrade.lock
flock -n 9 || { echo 'Upgrade already running'; exit 1; }
[[ -f "$OVERRIDE" ]] && { echo 'V2 override already installed. Check status before doing anything else.'; systemctl is-active "$SERVICE" "$RECEIPTS"; exit 0; }
for p in "$V2" "$UNITS/$RECEIPTS" "$OVERRIDE"; do
  [[ ! -e "$p" && ! -L "$p" ]] || { echo "Review existing $p"; exit 1; }
done
[[ ! -L "$UNITS/$SERVICE.d" && -d "$BASE" && ! -L "$BASE" && -s /etc/vtab-visitor-alerts/private.json ]]
[[ -f "$DIST/index.html" && ! -L "$DIST" && -x node_modules/.bin/vite ]]
[[ $(df -Pk / | awk 'NR==2{print $4}') -ge 3145728 ]]
[[ $(git rev-parse HEAD) == f08b22b50d2e522590e8d4ef01010aa1d0510d1a ]] || { echo 'Website version changed. Stopped before publishing.'; exit 1; }
git diff --quiet HEAD -- || { echo 'Tracked files have changed. No changes made.'; exit 1; }
git diff --quiet HEAD "$REV" -- . ':(exclude)src/App.tsx' ':(exclude)ops/visitor-alerts'
echo "5229846345a087e58b207b97fa03bd037f6ee7b9f0416d89fae995a0513b52c4  $BASE/telegram.py" | sha256sum -c -
systemctl is-active --quiet "$SERVICE"
systemctl is-active --quiet nginx
command -v rsync >/dev/null
WORK=$(mktemp -d /tmp/vtab-alert-v2.XXXXXX)
STAGE=$WORK/release
OPS=$STAGE/ops/visitor-alerts
BACKUP=
changed=0
published=0
finish(){
  local rc=$?
  trap - EXIT ERR
  set +e
  if ((rc && changed)); then
    echo 'Restoring original service and site...'
    systemctl stop "$SERVICE" "$RECEIPTS"
    rm -f -- "$OVERRIDE" "$UNITS/$RECEIPTS"
    if [[ -d "$V2" ]]; then mv "$V2" "$BACKUP/failed-release"; fi
    systemctl daemon-reload
    systemctl reset-failed "$SERVICE"
    systemctl start "$SERVICE" || echo 'Check the original alert service.'
    if ((published)); then
      rsync -a --checksum "$BACKUP/dist/" "$DIST/" || echo 'Manual website restore required.'
    fi
    echo "Backup $BACKUP"
  fi
  rm -rf -- "$WORK"
  exit "$rc"
}
trap finish EXIT
trap 'echo "Stopped at upgrade line $LINENO"' ERR
mkdir "$STAGE"
git archive "$REV" | tar -x -C "$STAGE"
cmp "$OPS/telegram.py" "$BASE/telegram.py"
echo 'Testing private alerts...'
node "$OPS/check-routes.cjs"
(cd "$OPS" && /usr/bin/python3 -B -m unittest -q)
# Use a distro-signed reader. Extract locally so no OS packages are installed or upgraded.
if ! /usr/bin/python3 -I -B -c 'import maxminddb' 2>/dev/null; then
  echo 'Getting the Ubuntu MMDB reader for local use...'
  (cd "$WORK"
    apt-get download python3-maxminddb
    dpkg-deb -x ./python3-maxminddb_*.deb reader
    mkdir "$OPS/vendor"
    cp -a reader/usr/lib/python3/dist-packages/maxminddb* "$OPS/vendor/"
    cp -L reader/usr/share/doc/python3-maxminddb/copyright "$OPS/vendor/copyright"
  )
fi
/usr/bin/python3 -I -B "$OPS/insights.py" check
echo 'Staging the website with the five in-app service signals...'
ln -s "$REPO/node_modules" "$STAGE/node_modules"
for name in .env .env.local .env.production .env.production.local; do
  if [[ -f "$REPO/$name" ]]; then cp -p -- "$REPO/$name" "$STAGE/$name"; fi
done
(cd "$STAGE"
  export VITE_GA4_MEASUREMENT_ID=G-N3XPTEQ4KK
  npm run build > "$WORK/build.log" 2>&1 || { tail -25 "$WORK/build.log"; exit 1; }
  SEO_DIST_PATH=dist node --test scripts/seo-build.test.mjs scripts/organic-content.test.mjs
  cmp dist/sitemap.xml "$DIST/sitemap.xml"
  test -s dist/index.html
  for key in 'Admin login' G-N3XPTEQ4KK interest_databricks interest_powerbi interest_qlik interest_tableau interest_biqa; do
    grep -rqF --include='*.js' "$key" dist/assets
  done
)
BACKUP=$(mktemp -d /root/vtab-alerts-backup.XXXXXX)
cp -a "$DIST" "$BACKUP/dist"
cp -a "$BASE/telegram.py" "$UNITS/$SERVICE" "$BACKUP/"
echo "Backup $BACKUP"
changed=1
install -d -m 755 "$V2"
for file in insights reports receipts location_db telegram; do
  install -m 644 "$OPS/$file.py" "$V2/$file.py"
done
if [[ -d "$OPS/vendor" ]]; then cp -a "$OPS/vendor" "$V2/"; chmod -R a+rX "$V2/vendor"; fi
mkdir -p "$UNITS/$SERVICE.d"
install -m 644 "$OPS/v2.conf" "$OVERRIDE"
install -m 644 "$OPS/$RECEIPTS" "$UNITS/$RECEIPTS"
systemd-analyze verify "$UNITS/$SERVICE" "$UNITS/$RECEIPTS"
systemctl daemon-reload
systemctl start "$RECEIPTS"
sleep 2
test -s /run/vtab-receipts/events.json
systemctl restart "$SERVICE"
sleep 5
check_units(){
  for u in "$SERVICE" "$RECEIPTS"; do
    systemctl is-active --quiet "$u"
    [[ $(systemctl show -p NRestarts --value "$u") == 0 ]]
  done
}
check_units
test -s /var/lib/vtab-visitor-alerts/reports.sqlite3
published=1
rsync -a --checksum --chmod=D755,F644 --exclude='*.html' "$STAGE/dist/" "$DIST/"
rsync -a --checksum --chmod=D755,F644 --include='*/' --include='*.html' --exclude='*' "$STAGE/dist/" "$DIST/"
SITE=https://www.vtabsquare.com
curl -fsS --max-time 20 --compressed "$SITE/" -o "$WORK/home"
asset=$(grep -oE '/assets/index-[A-Za-z0-9_-]+\.js' "$DIST/index.html" | head -1)
test -n "$asset"
grep -Fq "$asset" "$WORK/home"
curl -fsS --max-time 20 --compressed "$SITE$asset" -o "$WORK/asset"
cmp "$WORK/asset" "$DIST$asset"
curl -fsS --max-time 20 "$SITE/sitemap.xml" -o /dev/null
echo 'Checking local DB-IP City Lite download...'
for n in {1..30}; do
  compgen -G '/var/lib/vtab-visitor-alerts/geo/city-*.mmdb' >/dev/null && break
  sleep 2
done
check_units
echo 'VTAB ALERTS V2 ACTIVE'
if compgen -G '/var/lib/vtab-visitor-alerts/geo/city-*.mmdb' >/dev/null; then
  echo 'Local location lookup: database ready'
else
  echo 'Local location lookup: PENDING. Check again in a few minutes. Failed downloads retry automatically.'
fi
/usr/bin/python3 -I -B - <<'PY'
import json,time
data=json.load(open('/run/vtab-receipts/events.json'))
assert time.time()-data['heartbeat']<90
print('Server enquiry log:','available' if data['available'] else 'UNAVAILABLE. Check the lead log path. Browser reports only.')
PY
echo 'Next: open the Power BI or migration service page on mobile data and check Telegram.'
