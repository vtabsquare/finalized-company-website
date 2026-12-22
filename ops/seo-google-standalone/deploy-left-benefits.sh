#!/usr/bin/env bash
# Publish only public assets and HTML. Leave all running services and account settings alone.
set -Eeuo pipefail
cd /var/www/vtabsquare-company-website
REPO=$PWD
DIST=$REPO/dist
SITE=https://www.vtabsquare.com
REV=$(git rev-parse --verify "$1^{commit}")
BASE=51e785038a31e49cf9435d0b1b6313df68a80a83
[[ $EUID == 0 && $(git rev-parse "$REV^") == "$BASE" ]]
[[ -d node_modules && -s dist/index.html && ! -L dist && ! -L dist/assets ]]
exec 9>/run/vtab-visitor-upgrade.lock
flock -n 9 || { echo 'Another deployment is running.'; exit 1; }
WORK=$(mktemp -d /tmp/vtab-left-benefits.XXXXXX)
STAGE=$WORK/release
changed=0
html=(--include='*/' --include='*.html' --exclude='*')
finish(){
  local rc=$?
  trap - EXIT INT TERM HUP ERR
  if (( rc != 0 && changed )); then
    echo "Restoring previous HTML from $BACKUP"
    rsync -ac "${html[@]}" "$BACKUP/dist/" "$DIST/" || echo "Check restore manually: $BACKUP" >&2
  fi
  rm -rf -- "$WORK"
  exit "$rc"
}
trap finish EXIT
trap 'exit 1' INT TERM HUP
trap 'echo "Stopped at line $LINENO" >&2' ERR
download(){ curl -fsSL --proto-redir =https --max-redirs 3 --compressed --max-time 30 --retry 1 "$SITE$1" -o "$WORK/$2"; }
check_public(){
  download /seo-intelligence/health health
  grep -Fq '"status":"ok"' "$WORK/health"
  download /sitemap.xml sitemap
  cmp "$DIST/sitemap.xml" "$WORK/sitemap"
}
check_public
mkdir "$STAGE"
# Rebuild the last deployment with the same source set used by deploy-hero-benefits.sh.
git archive "$BASE" -- . ':(exclude)ops/seo-google-standalone/deploy-hero-benefits.sh' ':(exclude)ops/seo-google-standalone/deploy-showcase.sh' ':(exclude)ops/seo-google-standalone/deploy-directory.sh' ':(exclude)ops/seo-google-standalone/deploy-enterprise.sh' ':(exclude)ops/seo-google-standalone/deploy-navigation.sh' | tar -x -C "$STAGE"
ln -s "$REPO/node_modules" "$STAGE/node_modules"
for name in .env .env.local .env.production .env.production.local; do
  if [[ -f "$REPO/$name" ]]; then cp -p -- "$REPO/$name" "$STAGE/$name"; fi
done
cd "$STAGE"
export VITE_GA4_MEASUREMENT_ID=G-N3XPTEQ4KK
build(){
  npm run build > "$WORK/build.log" 2>&1 || { tail -20 "$WORK/build.log"; exit 1; }
  cmp dist/sitemap.xml "$DIST/sitemap.xml"
}
entry(){ grep -oE '/assets/index-[A-Za-z0-9_-]+\.js' "$1" | sed -n '1p'; }
echo 'Checking the active site before applying the left-side benefits panel...'
old=$(entry "$DIST/index.html")
[[ -n "$old" && -s "$DIST$old" ]]
download / home
grep -Fq "$old" "$WORK/home"
build
if [[ "$old" != "$(entry dist/index.html)" ]] || ! cmp -s "$DIST$old" "dist$old"; then
  echo 'Unrecognized production bundle. No changes made.'
  exit 1
fi
echo "Matched public version $BASE"
git -C "$REPO" archive "$REV" src/components/HeroSection.tsx src/styles/hero-benefits.css scripts/navigation.test.mjs | tar -x
echo 'Testing and building the left-side benefits panel...'
build
tests=(scripts/service-directory.test.mjs scripts/seo-build.test.mjs scripts/organic-content.test.mjs scripts/navigation.test.mjs)
if [[ -f scripts/consultation-shortcut.test.mjs ]]; then tests+=(scripts/consultation-shortcut.test.mjs); fi
SEO_DIST_PATH=dist node --test "${tests[@]}" ops/seo-google-standalone/*.test.mjs > "$WORK/test.log" 2>&1 || { tail -26 "$WORK/test.log"; exit 1; }
tail -8 "$WORK/test.log"
node ops/visitor-alerts/check-routes.cjs
new=$(entry dist/index.html)
[[ -n "$new" && "$old" != "$new" && "$old" == "$(entry "$DIST/index.html")" ]]
for label in 'Reporting & Analytics' Accelerators 'Reach Us' 'Opportunity' 'more-dropdown' 'Admin login' 'vtab:consult' 'vt-offer' 'G-N3XPTEQ4KK'; do
  grep -Fq "$label" "dist$new" || { echo "Missing $label"; exit 1; }
done
if grep -qF 'Dashboard Gallery' "dist$new"; then echo 'Old navigation remains'; exit 1; fi
for label in 'Free consultation' 'One Platform. Infinite Enterprise Power.'; do
  grep -rqF --include='*.js' "$label" dist/assets || { echo "Missing $label"; exit 1; }
done
grep -rqF --include='*.css' '.vt-launch' dist/assets
for label in 'vt-hero-stage' 'vt-hero-shade' 'vt-benefits' 'Process automation' 'Quality checks' 'Time savings' 'OpEx savings' 'CapEx savings' 'hero-schedule-demo-btn' 'vt-showcase-grid' 'vt-spotlight' 'Featured service' 'Power BI semantic model QA'; do
  grep -Fq "$label" "dist$new" || { echo "Missing homepage content: $label"; exit 1; }
done
style=$(grep -oE '/assets/index-[A-Za-z0-9_-]+\.css' dist/index.html | sed -n '1p')
[[ -n "$style" && -s "dist$style" ]]
grep -Fq '.vt-showcase-toggle' "dist$style"
grep -Fq '.vt-spotlight' "dist$style"
grep -Fq '.vt-benefits' "dist$style"
grep -Fq '.vt-hero-stage' "dist$style"
BACKUP=$(mktemp -d /root/vtab-left-benefits.XXXXXX)
echo "Backup: $BACKUP"
cp -a "$DIST" "$BACKUP/dist"
# Existing versioned assets stay available to open tabs and rollback.
rsync -ac --ignore-existing --chmod=D755,F644 dist/assets/ "$DIST/assets/"
changed=1
rsync -ac --chmod=D755,F644 "${html[@]}" dist/ "$DIST/"
for route in / /about /careers /contact /solutions /insights/ /power-bi-consulting-services/; do
  download "$route" page
  grep -qF "$new" "$WORK/page"
done
download "$new" bundle
cmp "$WORK/bundle" "dist$new"
download "$style" stylesheet
cmp "$WORK/stylesheet" "dist$style"
for icon in dist/assets/{ai,bars,code,cross,migration,qa,rings,automation,quality,time,opex,capex}-*.svg; do
  [[ -f "$icon" ]] || continue
  download "${icon#dist}" icon
  cmp "$WORK/icon" "$icon"
done
for chunk in dist/assets/{PortfolioSection,Vtab365HomeSection,BiDashboardsSection}-*.js; do
  [[ -f "$chunk" ]] || continue
  download "${chunk#dist}" chunk
  cmp "$WORK/chunk" "$chunk"
done
check_public
echo 'VTAB LEFT BENEFITS VERIFIED'
echo "Previous website backed up in $BACKUP"
