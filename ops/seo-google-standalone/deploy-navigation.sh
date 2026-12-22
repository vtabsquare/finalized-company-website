#!/usr/bin/env bash
# Publish only public assets and HTML. Leave all running services and account settings alone.
set -Eeuo pipefail
cd /var/www/vtabsquare-company-website
REPO=$PWD
DIST=$REPO/dist
SITE=https://www.vtabsquare.com
REV=$(git rev-parse --verify "$1^{commit}")
BASE=c8674ea4628a8e3333c7c8dc013a39d3d2ebb7a6
[[ $EUID == 0 && $(git rev-parse "$REV^") == "$BASE" ]]
[[ -d node_modules && -s dist/index.html && ! -L dist && ! -L dist/assets ]]
exec 9>/run/vtab-visitor-upgrade.lock
flock -n 9 || { echo 'Another deployment is running.'; exit 1; }
WORK=$(mktemp -d /tmp/vtab-navigation.XXXXXX)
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
git archive "$BASE" | tar -x -C "$STAGE"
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
echo 'Checking the active site before applying the navigation change...'
old=$(entry "$DIST/index.html")
[[ -n "$old" && -s "$DIST$old" ]]
download / home
grep -Fq "$old" "$WORK/home"
# Only accept a reviewed public build. Keep the deployed consultation version and provider configuration.
match=''
for candidate in "$BASE" 95bad0961d0d8c449c8d7364ed15bc451fabe157 6a51579f88249d91af87c2ea5d909724238b8a9d; do
  if [[ "$candidate" != "$BASE" ]]; then
    git -C "$REPO" archive "$candidate" src/App.tsx src/lib/consultation.mjs src/lib/consultation.css | tar -x
    if [[ "$candidate" == 95bad0961d0d8c449c8d7364ed15bc451fabe157 ]]; then
      git -C "$REPO" archive "$candidate" scripts/consultation-shortcut.test.mjs | tar -x
    else
      rm -f scripts/consultation-shortcut.test.mjs
    fi
  fi
  build
  if [[ "$old" == "$(entry dist/index.html)" ]] && cmp -s "$DIST$old" "dist$old"; then match=$candidate; break; fi
done
[[ -n "$match" ]] || { echo 'Unrecognized production bundle. No changes made.'; exit 1; }
echo "Matched public version $match"
git -C "$REPO" archive "$REV" src/components/Navbar.tsx src/components/Footer.tsx scripts/navigation.test.mjs | tar -x
echo 'Testing and building the navigation update...'
build
tests=(scripts/seo-build.test.mjs scripts/organic-content.test.mjs scripts/navigation.test.mjs)
if [[ -f scripts/consultation-shortcut.test.mjs ]]; then tests+=(scripts/consultation-shortcut.test.mjs); fi
SEO_DIST_PATH=dist node --test "${tests[@]}" ops/seo-google-standalone/*.test.mjs > "$WORK/test.log" 2>&1 || { tail -26 "$WORK/test.log"; exit 1; }
tail -8 "$WORK/test.log"
node ops/visitor-alerts/check-routes.cjs
new=$(entry dist/index.html)
[[ -n "$new" && "$old" != "$new" && "$old" == "$(entry "$DIST/index.html")" ]]
for label in 'Dashboard Gallery' Accelerators 'Reach Us' 'Admin login' 'vtab:consult' 'G-N3XPTEQ4KK'; do
  grep -Fq "$label" "dist$new" || { echo "Missing $label"; exit 1; }
done
if grep -qF 'more-dropdown-btn' "dist$new"; then echo 'Old dropdown remains'; exit 1; fi
grep -rqF --include='*.js' 'Free consultation' dist/assets
if [[ "$match" == "$BASE" ]]; then
  grep -Fq 'vt-offer' "dist$new"
  grep -rqF --include='*.css' '.vt-launch' dist/assets
fi
BACKUP=$(mktemp -d /root/vtab-navigation.XXXXXX)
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
check_public
echo 'VTAB NAVIGATION UPDATE VERIFIED'
echo 'Home | Accelerators | Dashboard Gallery | Company | Careers | Reach Us'
echo "Previous website backed up in $BACKUP"
