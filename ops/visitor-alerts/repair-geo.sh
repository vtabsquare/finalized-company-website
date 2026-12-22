#!/bin/bash
# Pinned, repeatable location-only repair for the original Telegram v2 installation.
set -Eeuo pipefail
[[ $EUID == 0 && ${1:-} =~ ^[0-9a-f]{40}$ ]] || { echo 'Expected a reviewed commit and root shell'; exit 1; }
cd /var/www/vtabsquare-company-website
rev=$1
old=cc4130ad4cdf2e68635815aba286e3674c553cdf
base=/opt/vtab-visitor-alerts/v2
unit=vtab-visitor-alerts.service
exec 9>/run/vtab-visitor-upgrade.lock
flock -n 9 || { echo 'Another upgrade is in progress'; exit 1; }
systemctl is-active --quiet "$unit"
work=$(mktemp -d /tmp/vtab-geo.XXXXXX)
changed=0
backup=''
finish(){
  rc=$?
  trap - ERR EXIT
  set +e
  if (( changed && rc )); then
    echo 'Restoring previous alert code...'
    cp -p "$backup/insights.py" "$backup/location_db.py" "$base/"
    systemctl restart "$unit" || echo 'Check the visitor service.'
  fi
  rm -rf -- "$work"
  exit "$rc"
}
trap finish EXIT
trap 'echo "Geo repair stopped near line $LINENO"' ERR
git archive "$rev" ops/visitor-alerts | tar -x -C "$work"
src=$work/ops/visitor-alerts
for file in insights.py location_db.py; do
  [[ -f "$base/$file" && ! -L "$base/$file" ]]
  git show "$old:ops/visitor-alerts/$file" > "$work/old-$file"
  if ! cmp -s "$base/$file" "$work/old-$file" && ! cmp -s "$base/$file" "$src/$file"; then
    echo "$file changed since deployment. No changes made."
    exit 1
  fi
done
if [[ -d "$base/vendor" ]]; then ln -s "$base/vendor" "$src/vendor"; fi
(cd "$src" && /usr/bin/python3 -B -m unittest -q && /usr/bin/python3 -I -B insights.py check)
backup=$(mktemp -d /root/vtab-geo-backup.XXXXXX)
cp -p "$base/insights.py" "$base/location_db.py" "$backup/"
echo "Geo code backup $backup"
changed=1
for file in location_db.py insights.py; do
  install -m 644 "$src/$file" "$base/$file"
done
systemctl restart "$unit"
sleep 4
systemctl is-active --quiet "$unit"
[[ $(systemctl show "$unit" -p NRestarts --value) == 0 ]]
inv=$(systemctl show "$unit" -p InvocationID --value)
[[ "$inv" =~ ^[a-f0-9]{32}$ ]]
changed=0
echo 'Checking the current service run. Downloads can take a few minutes.'
logs(){
  journalctl "_SYSTEMD_INVOCATION_ID=$inv" -o cat --no-pager -n 80 | sed -n '/^Geo /p'
}
previous=''
for i in {1..75}; do
  systemctl is-active --quiet "$unit"
  current=$(logs)
  if [[ "$current" != "$previous" ]]; then
    printf '%s\n' "${current#"$previous"}"
    previous=$current
  fi
  if [[ "$current" == *'Geo ready:'* ]]; then
    echo 'VTAB GEO LOOKUP VERIFIED'
    exit 0
  fi
  if [[ "$current" == *'Geo retry in '* ]]; then
    echo 'Location coverage incomplete. The updated service will retry automatically.'
    exit 2
  fi
  sleep 2
done
echo 'Still waiting. To recheck the current lookup status run:'
echo "journalctl -u $unit -n 30 --no-pager -o cat | grep '^Geo '"
exit 2
