#!/usr/bin/env bash
# One staged deployment for the public website and private organic-growth dashboard.
set -Eeuo pipefail
test "$EUID" -eq 0 || { echo 'Run as root'; exit 1; }
COMMIT="${1:?Pass the reviewed release commit SHA}"
[[ "$COMMIT" =~ ^[a-f0-9]{40}$ ]] || { echo 'Expected exact commit SHA'; exit 1; }
REPO=/var/www/vtabsquare-company-website
DIST="$REPO/dist"
DASH=/opt/vtab-seo-google
SERVICE=vtab-seo-google
STAGE=$(mktemp -d /tmp/vtab-organic-v4.XXXXXX)
BACKUP=''
changed=0
finish(){
  rc=$?
  trap - EXIT
  if ((rc!=0&&changed)); then
    echo 'Deployment failed; restoring the previous public website and dashboard...'
    systemctl stop "$SERVICE" || true
    if [[ -d "$BACKUP/dist" && -d "$DIST" && ! -L "$DIST" ]]; then
      rsync -a --checksum --delete "$BACKUP/dist/" "$DIST/" || echo 'WEBSITE RESTORE FAILED: use the retained backup.'
    fi
    cp -a -- "$BACKUP/worker.mjs" "$BACKUP/international.mjs" "$DASH/" || echo 'DASHBOARD RESTORE FAILED: use the retained backup.'
    rm -f -- "$DASH/organic-growth.mjs"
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
git merge-base --is-ancestor HEAD "$COMMIT" || { echo 'STOP: local repository diverged'; exit 1; }
test -z "$(git status --porcelain --untracked-files=no)" || { echo 'STOP: tracked source has local edits'; exit 1; }
command -v rsync >/dev/null
test -d "$DIST" && test ! -L "$DIST" && test -s "$DIST/index.html"
test -x "$REPO/node_modules/.bin/vite"
test "$(df -Pk / | awk 'NR==2{print $4}')" -ge $((5*1024*1024)) || { echo 'STOP: need at least 5 GiB free before staging and backup'; exit 1; }
test ! -e "$DASH/organic-growth.mjs" && test ! -L "$DASH/organic-growth.mjs" || { echo 'STOP: V4 module is already installed'; exit 1; }
for file in server worker intelligence international; do test -f "$DASH/$file.mjs" && test ! -L "$DASH/$file.mjs"; done
(cd "$DASH"; sha256sum -c <<'HASH'
fe2d0ba972b1bd4e8d2a36aadff529928d74aab940e010b43eb2c9775cba3f25  server.mjs
ef7721cdc2113a59e0d22b36494d6c4f99e810a237c6d5595457b67fef2c96ed  worker.mjs
0e9e9f8c476b0a1cc8b7c06b82b73b1631ce9c3219182eb323b23fb6ec5230c1  intelligence.mjs
HASH
)
intlHash=$(sha256sum "$DASH/international.mjs" | awk '{print $1}')
if [[ "$intlHash" != 2a4918ad968e7b130224cd39de589dd677a83a3991b07399065a6548287260b9 && "$intlHash" != 5e6058639aa4011a882168b9f2678bdac47df57ce0d63a3185def383447e21ae ]]; then
  echo 'STOP: installed international module does not match V3 or V3.1'; exit 1
fi
systemctl is-active "$SERVICE"
echo 'Staging pinned source...'
git archive "$COMMIT" | tar -x -C "$STAGE"
# The release does not change package dependencies. Reuse installed node_modules;
# copy existing build environment without printing it. Explicitly retain confirmed GA4 measurement ID.
ln -s "$REPO/node_modules" "$STAGE/node_modules"
for name in .env .env.local .env.production .env.production.local; do
  if [[ -f "$REPO/$name" ]]; then cp -p -- "$REPO/$name" "$STAGE/$name"; fi
done
(cd "$STAGE"
  export VITE_GA4_MEASUREMENT_ID=G-N3XPTEQ4KK
  npm run build
  SEO_DIST_PATH=dist node --test scripts/seo-build.test.mjs scripts/organic-content.test.mjs ops/seo-google-standalone/*.test.mjs
  for file in worker international organic-growth; do node --check "ops/seo-google-standalone/$file.mjs"; done
  test -s dist/index.html
  test -s dist/resources/migration-assessment-checklist.csv
  grep -rqF --include='*.js' G-N3XPTEQ4KK dist/assets
  test "$(grep -c '<loc>' dist/sitemap.xml)" -eq 25
)
# Refuse dependency/config changes to the live repository checkout during this release.
git diff --quiet HEAD "$COMMIT" -- package.json package-lock.json || { echo 'STOP: dependency manifest differs from installed checkout'; exit 1; }
echo 'Creating backups...'
BACKUP=$(mktemp -d /root/vtab-organic-v4-backup.XXXXXX)
chmod 700 "$BACKUP"
cp -a -- "$DIST" "$BACKUP/dist"
cp -a -- "$DASH/worker.mjs" "$DASH/international.mjs" "$BACKUP/"
test -s "$BACKUP/dist/index.html" && test -s "$BACKUP/worker.mjs"
changed=1
echo 'Publishing website assets before HTML, retaining previously referenced assets...'
rsync -a --checksum --chmod=D755,F644 --exclude='*.html' "$STAGE/dist/" "$DIST/"
rsync -a --checksum --chmod=D755,F644 --include='*/' --include='*.html' --exclude='*' "$STAGE/dist/" "$DIST/"
echo 'Installing private dashboard update...'
systemctl stop "$SERVICE"
for file in international.mjs organic-growth.mjs worker.mjs; do
  install -m 0644 "$STAGE/ops/seo-google-standalone/$file" "$DASH/$file"
done
systemctl start "$SERVICE"
sleep 3
systemctl is-active "$SERVICE"
curl -fsS --max-time 20 https://www.vtabsquare.com/seo-intelligence/health
echo
PAGE=$(curl -fsS --max-time 20 https://www.vtabsquare.com/seo-intelligence/)
grep -Fq 'href="/seo-intelligence/auth/start"' <<< "$PAGE"
STATUS=$(curl -sS -o /dev/null --max-time 20 -w '%{http_code}' -X POST -H 'Content-Type: application/json' -H 'X-Vtab-Request: 1' -H 'Origin: https://www.vtabsquare.com' -d '{}' https://www.vtabsquare.com/seo-intelligence/api/v4/growth)
test "$STATUS" = 401
# Verify every public canonical from the staged sitemap actually serves its own metadata.
while IFS= read -r url; do
  PAGE=$(curl -fsS --max-time 20 "$url")
  grep -Fq "rel=\"canonical\" href=\"$url\"" <<< "$PAGE" || { echo "Canonical verification failed: $url"; exit 1; }
  printf 'Verified: %s\n' "$url"
done < <(sed -n 's@.*<loc>\([^<]*\)</loc>.*@\1@p' "$STAGE/dist/sitemap.xml")
curl -fsS --max-time 20 -o /dev/null https://www.vtabsquare.com/resources/migration-assessment-checklist.csv
REMOTE_SITEMAP=$(curl -fsS --max-time 20 https://www.vtabsquare.com/sitemap.xml)
test "$(grep -c '<loc>' <<< "$REMOTE_SITEMAP")" -eq 25
# Track the published code only after successful runtime checks.
git merge --ff-only "$COMMIT"
changed=0
echo 'ORGANIC LEAD GROWTH V4 DEPLOYMENT SUCCESSFUL'
echo "Backup: $BACKUP"
echo 'Open International SEO / Organic lead growth, capture latest week, verify the new articles and enquiry modal.'
