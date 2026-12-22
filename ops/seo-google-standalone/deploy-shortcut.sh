#!/usr/bin/env bash
# Publish only public assets and HTML. Leave all running services and account settings alone.
set -Eeuo pipefail
cd /var/www/vtabsquare-company-website
REPO=$PWD
DIST=$REPO/dist
SITE=https://www.vtabsquare.com
REV=$(git rev-parse --verify "$1^{commit}")
BASE=4a484bed676b33707703ede30157556432c37320
[[ $EUID == 0 && $(git rev-parse "$REV^") == "$BASE" ]]
[[ -d node_modules && -s dist/index.html && ! -L dist && ! -L dist/assets ]]
exec 9>/run/vtab-visitor-upgrade.lock
flock -n 9 || { echo 'Another deployment is running.'; exit 1; }
WORK=$(mktemp -d /tmp/vtab-shortcut.XXXXXX)
STAGE=$WORK/release
changed=0
html=(--include='*/' --include='*.html' --exclude='*')
finish(){
  local rc=$?
  trap - EXIT INT TERM
  if (( rc != 0 && changed )); then
    echo "Restoring previous HTML from $BACKUP"
    rsync -ac "${html[@]}" "$BACKUP/dist/" "$DIST/" || echo "Check restore manually: $BACKUP" >&2
  fi
  rm -rf -- "$WORK"
  exit "$rc"
}
trap finish EXIT
trap 'exit 1' INT TERM
trap 'echo "Stopped at line $LINENO" >&2' ERR
download(){ curl -fsS --compressed --max-time 30 --retry 1 "$SITE$1" -o "$WORK/$2"; }
providers(){
  for p in google microsoft; do download "/seo-intelligence/consult/$p" "$p"; done
  grep -qF 'accounts.google.com' "$WORK/google"
  grep -qF 'login.microsoftonline.com/common/' "$WORK/microsoft"
}
providers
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
echo 'Checking existing public release...'
build
old=$(entry "$DIST/index.html")
[[ -n "$old" && "$old" == "$(entry dist/index.html)" ]] || { echo 'Live bundle differs from expected release. No changes made.'; exit 1; }
git -C "$REPO" archive "$REV" src/App.tsx src/lib/consultation.css src/lib/consultation.mjs scripts/consultation-shortcut.test.mjs | tar -x
echo 'Testing and building new shortcut...'
node --test scripts/consultation-shortcut.test.mjs
build
SEO_DIST_PATH=dist node --test scripts/seo-build.test.mjs scripts/organic-content.test.mjs ops/seo-google-standalone/*.test.mjs > "$WORK/test.log" 2>&1 || { grep -E 'not ok|✖|fail ' "$WORK/test.log" || true; exit 1; }
new=$(entry dist/index.html)
[[ -n "$new" && "$old" != "$new" && "$old" == "$(entry "$DIST/index.html")" ]]
grep -qF 'vtab-consult-ready' "dist$new"
grep -rqF --include='*.css' '.vt-launch' dist/assets
grep -rqF --include='*.js' 'Dismiss consultation shortcut' dist/assets
BACKUP=$(mktemp -d /root/vtab-shortcut.XXXXXX)
echo "Backup: $BACKUP"
cp -a "$DIST" "$BACKUP/dist"
# Existing versioned assets stay available to open tabs and rollback.
rsync -ac --ignore-existing --chmod=D755,F644 dist/assets/ "$DIST/assets/"
changed=1
rsync -ac --chmod=D755,F644 "${html[@]}" dist/ "$DIST/"
for route in / /insights/ /power-bi-consulting-services/; do
  download "$route" page
  grep -qF "$new" "$WORK/page"
done
download "$new" bundle
cmp "$WORK/bundle" "dist$new"
providers
echo "PASS: 3-second consultation shortcut deployed. Google and Microsoft provider pages reachable."
