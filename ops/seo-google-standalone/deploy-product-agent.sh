#!/usr/bin/env bash
# Publish only public assets and HTML. Leave all running services and account settings alone.
set -Eeuo pipefail
cd /var/www/vtabsquare-company-website
REPO=$PWD
DIST=$REPO/dist
SITE=https://www.vtabsquare.com
REV=$(git rev-parse --verify "$1^{commit}")
SOURCE=cf591bffa6c45d2609fd905eeb42ed9c3c7d8792
BASE=$(git rev-parse --verify "$SOURCE^")
AGENT=e5aed0842560da191f268a227e5d76d0f692d7be
PARENT=$(git rev-parse --verify "$REV^")
[[ $EUID == 0 && ( "$REV" == "$AGENT" || "$PARENT" == "$AGENT" ) ]]
[[ -d node_modules && -s dist/index.html && ! -L dist && ! -L dist/assets ]]
exec 9>/run/vtab-visitor-upgrade.lock
flock -n 9 || { echo 'Another deployment is running.'; exit 1; }
WORK=$(mktemp -d /tmp/vtab-product-agent.XXXXXX)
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
# Rebuild the last deployment with the same source set used by deploy-left-benefits.sh.
git archive "$BASE" -- . ':(exclude)ops/seo-google-standalone/deploy-left-benefits.sh' ':(exclude)ops/seo-google-standalone/deploy-hero-benefits.sh' ':(exclude)ops/seo-google-standalone/deploy-showcase.sh' ':(exclude)ops/seo-google-standalone/deploy-directory.sh' ':(exclude)ops/seo-google-standalone/deploy-enterprise.sh' ':(exclude)ops/seo-google-standalone/deploy-navigation.sh' | tar -x -C "$STAGE"
ln -s "$REPO/node_modules" "$STAGE/node_modules"
stage_agent(){
  git -C "$REPO" archive "$AGENT" src/components/AiChatBot.tsx src/components/agent src/components/ProductVideoStreamingPlayer.tsx src/data/agentProducts.ts src/styles/hero-benefits.css server/chat/knowledge.ts scripts/agent.test.mjs | tar -x -C "$STAGE"
}
if [[ "$PARENT" == "$AGENT" ]]; then
  # Reproduce exactly the source set used by the original agent rollout.
  stage_agent
  BASE=$AGENT
fi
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
echo 'Checking the current public release...'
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
# The current live stylesheet can also carry the previously approved borderless-only patch.
css_entry(){ grep -oE '/assets/index-[A-Za-z0-9_-]+\.css' "$1" | sed -n '1p'; }
before=$(css_entry "$DIST/index.html")
[[ -n "$before" && "$before" == "$(css_entry dist/index.html)" ]]
download "$before" previous.css
cmp "$WORK/previous.css" "$DIST$before"
python3 - "dist$before" "$DIST$before" <<'PYTHON'
from pathlib import Path
import re,sys
built,live=[Path(p).read_bytes() for p in sys.argv[1:]]
if not live.startswith(built): sys.exit("Unexpected stylesheet changes. Stopped.")
suffix=re.sub(rb'\s+',b'',live[len(built):])
if suffix and suffix!=b'/*VTAB-BorderlessBusinessBenefits*/.vt-benefits{background:transparent!important;border:none!important;border-radius:0!important;box-shadow:none!important;}.vt-benefits>div{background:transparent!important;}.vt-benefits>div::before{display:none!important;}':
    sys.exit("Unexpected added CSS. Stopped.")
PYTHON
if [[ "$PARENT" == "$AGENT" ]]; then
  cmp "$WORK/previous.css" "dist$before"
  git -C "$REPO" archive "$REV" src/components/HeroSection.tsx src/components/HeroBenefits.tsx src/styles/hero-benefits.css scripts/navigation.test.mjs | tar -x
else
  stage_agent
fi
echo 'Testing and building VTAB AI Agent...'
build
tests=(scripts/agent.test.mjs scripts/service-directory.test.mjs scripts/seo-build.test.mjs scripts/organic-content.test.mjs scripts/navigation.test.mjs)
if [[ -f scripts/consultation-shortcut.test.mjs ]]; then tests+=(scripts/consultation-shortcut.test.mjs); fi
SEO_DIST_PATH=dist node --test "${tests[@]}" ops/seo-google-standalone/*.test.mjs > "$WORK/test.log" 2>&1 || { tail -26 "$WORK/test.log"; exit 1; }
tail -8 "$WORK/test.log"
node ops/visitor-alerts/check-routes.cjs
# Run the bundled chat checks without live keys or customer data.
(cd "$WORK" && env -i PATH="$PATH" HOME="$WORK" CHAT_LOGGING=off CHAT_SEMANTIC_SEARCH=off \
  node --import "$STAGE/node_modules/tsx/dist/loader.mjs" "$STAGE/scripts/testChatAssistant.ts") > "$WORK/chat.log" 2>&1 || { tail -20 "$WORK/chat.log"; exit 1; }
tail -2 "$WORK/chat.log"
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
if [[ "$PARENT" == "$AGENT" ]]; then
  grep -Fq 'Defer server upgrades' "dist$new"
  grep -Fq 'Route invoices' "dist$new"
  grep -Fq 'repeat(5,minmax(0,1fr))' "dist$style"
fi
grep -Fq '.vt-hero-stage' "dist$style"
grep -Fq '.va-dialog' "dist$style"
grep -Fq 'ai-bot-launcher-btn' "dist$new"
agents=(dist/assets/Agent-*.js)
[[ ${#agents[@]} == 1 && -f "${agents[0]}" ]]
for marker in 'VTAB AI Agent' 'Calculate ROI' '/api/chat' '/api/enquiry' 'Microsoft Bookings' '/seo-intelligence/consult/'; do
  grep -Fq "$marker" "${agents[0]}" || { echo "Agent marker missing: $marker"; exit 1; }
done
[[ "$old" == "$(entry "$DIST/index.html")" ]]
cmp "$WORK/previous.css" "$DIST$before"
if [[ ${2:-} == --check ]]; then echo 'Build and release checks passed. No changes published.'; exit 0; fi
BACKUP=$(mktemp -d /root/vtab-product-agent.XXXXXX)
echo "Backup: $BACKUP"
cp -a "$DIST" "$BACKUP/dist"
# Existing versioned assets stay available to open tabs and rollback.
rsync -ac --ignore-existing --chmod=D755,F644 dist/assets/ "$DIST/assets/"
while IFS= read -r -d '' asset; do cmp "$asset" "$DIST/${asset#dist/}"; done < <(find dist/assets -type f -print0)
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
for chunk in dist/assets/{Agent,productStories,PortfolioSection,Vtab365HomeSection,BiDashboardsSection}-*.js; do
  [[ -f "$chunk" ]] || continue
  download "${chunk#dist}" chunk
  cmp "$WORK/chunk" "$chunk"
done
check_public
if [[ "$PARENT" == "$AGENT" ]]; then
  echo 'VTAB COMPACT BENEFITS VERIFIED'
else
  echo 'VTAB AGENT STATIC RELEASE VERIFIED'
fi
echo "Previous website backed up in $BACKUP"
