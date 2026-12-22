#!/bin/bash
# Single-host upgrade for the verified VTAB Telegram V2 and dashboard baseline.
set -Eeuo pipefail
[[ $EUID == 0 && ${1:-} =~ ^[0-9a-f]{40}$ ]] || { echo 'Run as root with the reviewed full revision.'; exit 1; }
REV=$1
BASE=3f837c7327940b1a85d2d24759e40e3b39d3bec6
REPO=/var/www/vtabsquare-company-website
DIST=$REPO/dist
DASH=/opt/vtab-seo-google
ALERT=/opt/vtab-visitor-alerts/v2
SEO=vtab-seo-google.service
RECEIPTS=vtab-receipts.service
WATCH=vtab-visitor-alerts.service
UNITS=/etc/systemd/system
DROP=$UNITS/$SEO.d/90-vtab-leads.conf
CFG=/etc/vtab-lead-intelligence
DATA=/var/lib/vtab-lead-intelligence
SITE=https://www.vtabsquare.com
cd "$REPO"
exec 9>/run/vtab-visitor-upgrade.lock
flock -n 9 || { echo 'Another upgrade is active.'; exit 1; }
[[ $(git rev-parse "$REV^") == "$BASE" ]]
[[ -d "$DIST" && ! -L "$DIST" && -f "$DIST/index.html" && -x node_modules/.bin/vite ]]
[[ -d "$DASH" && ! -L "$DASH" && -d "$ALERT" && ! -L "$ALERT" ]]
[[ ! -L "$UNITS/$SEO.d" && ! -L "$CFG" && ! -L "$CFG/lead.key" && ! -L "$CFG/providers.env" ]]
[[ ! -L "$DROP" && ! -L "$DASH/leads.mjs" ]]
if [[ -e "$DROP" || -e "$DASH/leads.mjs" ]]; then
  echo 'Existing Lead Intelligence installation detected. No changes made.'
  exit 1
fi
[[ $(git rev-parse HEAD) == f08b22b50d2e522590e8d4ef01010aa1d0510d1a ]] || { echo 'Website checkout changed. Review before deploying.'; exit 1; }
git diff --quiet HEAD -- || { echo 'Tracked production files changed.'; exit 1; }
[[ $(df -Pk / | awk 'NR==2{print $4}') -ge 3145728 ]]
command -v rsync >/dev/null
for unit in nginx "$SEO" "$WATCH" "$RECEIPTS"; do systemctl is-active --quiet "$unit"; done
for file in server.mjs worker.mjs; do
  git show "$BASE:ops/seo-google-standalone/$file" | cmp - "$DASH/$file"
done
for file in reports.py receipts.py; do
  git show "$BASE:ops/visitor-alerts/$file" | cmp - "$ALERT/$file"
done
WORK=$(mktemp -d /tmp/vtab-leads.XXXXXX)
STAGE=$WORK/release
changed=0
published=0
finish(){
  rc=$?
  trap - EXIT ERR
  set +e
  if ((rc!=0 && changed)); then
    echo "Restoring previous release from $BACKUP"
    if ((published)); then
      rsync -a --checksum "$BACKUP/dist/" "$DIST/" || echo 'Check website restore manually.'
    fi
    systemctl stop "$SEO" "$WATCH" "$RECEIPTS"
    cp -a "$BACKUP/server.mjs" "$BACKUP/worker.mjs" "$DASH/" || echo 'Check dashboard restore manually.'
    cp -a "$BACKUP/receipts.py" "$BACKUP/reports.py" "$ALERT/" || echo 'Check alert restore manually.'
    rm -f -- "$DROP" "$DASH/leads.mjs"
    systemctl daemon-reload
    systemctl start "$RECEIPTS" "$WATCH" "$SEO"
    systemctl is-active "$SEO" "$WATCH" "$RECEIPTS" || echo 'Check service status manually.'
    echo 'Retained the inbox key and any encrypted records for recovery.'
  fi
  rm -rf -- "$WORK"
  exit "$rc"
}
trap finish EXIT
trap 'echo "Stopped at release line $LINENO" >&2' ERR
mkdir "$STAGE"
git archive "$REV" | tar -x -C "$STAGE"
echo 'Checking consultation form, dashboard and Telegram...'
ln -s "$REPO/node_modules" "$STAGE/node_modules"
for name in .env .env.local .env.production .env.production.local; do
  if [[ -f "$REPO/$name" ]]; then cp -p -- "$REPO/$name" "$STAGE/$name"; fi
done
(
  cd "$STAGE"
  node ops/visitor-alerts/check-routes.cjs
  (cd ops/visitor-alerts && /usr/bin/python3 -B -m unittest -q)
  export VITE_GA4_MEASUREMENT_ID=G-N3XPTEQ4KK
  npm run build > "$WORK/build.log" 2>&1 || { tail -25 "$WORK/build.log"; exit 1; }
  SEO_DIST_PATH=dist node --test scripts/seo-build.test.mjs scripts/organic-content.test.mjs ops/seo-google-standalone/*.test.mjs
  cmp dist/sitemap.xml "$DIST/sitemap.xml"
  test -s dist/index.html
  for term in 'Admin login' G-N3XPTEQ4KK interest_databricks interest_powerbi interest_qlik interest_tableau interest_biqa 'vtab:consult' 'vt-consult' 'vtab:withdraw'; do
    grep -rqF --include='*.js' "$term" dist/assets
  done
)
BACKUP=$(mktemp -d /root/vtab-leads-backup.XXXXXX)
echo "Backup $BACKUP"
cp -a "$DIST" "$BACKUP/dist"
cp -a "$DASH/server.mjs" "$DASH/worker.mjs" "$ALERT/receipts.py" "$ALERT/reports.py" "$BACKUP/"
install -d -m 0700 "$CFG"
if [[ ! -e "$CFG/lead.key" ]]; then
  [[ ! -e "$DATA/inbox.enc" ]] || { echo 'Restore the original inbox key before retrying.'; exit 1; }
  /usr/bin/python3 -IB - <<'PY'
import os,secrets
with os.fdopen(os.open('/etc/vtab-lead-intelligence/lead.key',os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'wb') as f:
    f.write(secrets.token_bytes(32))
    f.flush()
    os.fsync(f.fileno())
PY
fi
[[ $(stat -c '%u:%a:%s' "$CFG/lead.key") == 0:600:32 ]]
if [[ ! -e "$CFG/providers.env" ]]; then
  (umask 077; printf '%s\n' '# Optional visitor client IDs only' '# VTAB_VISITOR_GOOGLE_ID=' '# VTAB_VISITOR_MICROSOFT_ID=' > "$CFG/providers.env")
fi
cat > "$WORK/leads.conf" <<'UNIT'
[Service]
StateDirectory=vtab-lead-intelligence
StateDirectoryMode=0700
Environment=VTAB_LEAD_DIR=/var/lib/vtab-lead-intelligence
LoadCredential=lead.key:/etc/vtab-lead-intelligence/lead.key
EnvironmentFile=-/etc/vtab-lead-intelligence/providers.env
UNIT
mkdir -p "$UNITS/$SEO.d"
changed=1
install -m 0644 "$WORK/leads.conf" "$DROP"
for file in leads.mjs server.mjs worker.mjs; do
  install -m 0644 "$STAGE/ops/seo-google-standalone/$file" "$DASH/$file"
done
for file in receipts.py reports.py; do
  install -m 0644 "$STAGE/ops/visitor-alerts/$file" "$ALERT/$file"
done
systemctl daemon-reload
systemctl restart "$SEO"
sleep 3
test -s "$DATA/inbox.enc"
test -f "$DATA/events.log"
[[ $(stat -c %a "$DATA/inbox.enc") == 600 ]]
systemctl restart "$RECEIPTS"
sleep 2
systemctl restart "$WATCH"
sleep 4
check_units(){
  for unit in "$SEO" "$WATCH" "$RECEIPTS"; do
    systemctl is-active --quiet "$unit"
    [[ $(systemctl show -p NRestarts --value "$unit") == 0 ]]
  done
}
check_units
download(){ curl -fsS --compressed --max-time 25 --retry 1 "$SITE$1" -o "$WORK/$2"; }
download /seo-intelligence/health health
grep -q '"status":"ok"' "$WORK/health"
curl -fsS --max-time 20 -H "Origin: $SITE" -H 'Content-Type: application/json' -H 'X-Vtab-Consult: 1' \
  --data '{}' "$SITE/seo-intelligence/consult/options" -o "$WORK/options"
code=$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' -H "Origin: $SITE" -H 'Content-Type: application/json' -H 'X-Vtab-Request: 1' \
  --data '{"action":"list"}' "$SITE/seo-intelligence/api/leads")
[[ $code == 401 ]] || { echo "Unexpected private inbox status $code"; exit 1; }
/usr/bin/python3 -IB - "$WORK/options" <<'PY'
import json,sys,time
with open(sys.argv[1]) as f:
    config=json.load(f)
assert 'Power BI consulting' in config['topics'] and len(config['timelines'])==3
for p in ('google','microsoft'):
    print(p.title(),'visitor prefill', 'configured' if config[p] else 'off')
with open('/run/vtab-receipts/events.json') as f:
    assert abs(time.time()-json.load(f)['heartbeat'])<90
PY
published=1
rsync -a --checksum --chmod=D755,F644 --exclude='*.html' "$STAGE/dist/" "$DIST/"
rsync -a --checksum --chmod=D755,F644 --include='*/' --include='*.html' --exclude='*' "$STAGE/dist/" "$DIST/"
download / home
for pattern in 'index-' 'consultation-'; do
  asset=$(find "$STAGE/dist/assets" -maxdepth 1 -name "$pattern*.js" -printf '/assets/%f\n' | head -1)
  test -n "$asset"
  if [[ "$pattern" == index- ]]; then
    asset=$(grep -oE '/assets/index-[A-Za-z0-9_-]+\.js' "$DIST/index.html" | head -1)
    grep -Fq "$asset" "$WORK/home"
  fi
  download "$asset" asset
  cmp "$WORK/asset" "$STAGE/dist$asset"
done
download /sitemap.xml sitemap
cmp "$WORK/sitemap" "$DIST/sitemap.xml"
check_units
echo 'VTAB LEAD INTELLIGENCE V3 ACTIVE'
echo 'Use Free consultation in the footer. Review new requests in Admin login → Lead inbox.'
echo "Backup $BACKUP"
