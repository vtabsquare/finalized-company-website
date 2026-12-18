# VTAB SEO Intelligence 2.0
Deployment is separate from the public React website. Keep the existing Google sign-in, read-only scopes, authorized email and GA4 property. Never expose credentials, raw CRM rows or visitor identity. Existing GA4 data collection is unchanged.

## Features
- Realtime GA4 active users, views, events, country and page-title reports (30 minutes; title is not URL path).
- Current versus prior keyword positions, high-impression/low-CTR and near-first-page opportunity rules, commercial content briefs, nine target markets, GA4 countries and channel-specific CTA/enquiry events. Missing, malformed or thresholded provider results are unavailable rather than zero. Search Console ends 3 UTC days ago; GA4 ends yesterday and remains subject to processing/report time zone differences.
- Lead pipeline separates GA4 event counts from CRM aggregate figures; it cannot identify individual users or establish a person-level attribution funnel.
- Optional public competitor metadata checks; no competitor rankings or volume guessed. Optional locally hosted Ollama suggestions based only on aggregate inputs.
- Expanded bounded technical audit (40 pages, 100 requests) and URL inspection (40 URLs). Google indexing is not a site-wide count; audit is heuristic, PageSpeed scores are lab results. PageSpeed requests have a longer timeout; API quota/enablement remains external.
- Protected Atomic JSON aggregate history (365 records), daily collection, Monday rolling 7-day and first-of-month rolling 28-day snapshots, dashboard alerts, native .xlsx export and browser Print/Save PDF. No automated email or third-party notification is sent by default.
- Daily scheduler checks every 30 minutes (first check 60 seconds after service starts). Without service account access, it collects public audits and reports private data unavailable. PageSpeed is on demand; speed snapshots are saved.

## Install
Run `deploy-v2.sh` with the reviewed release commit from the existing server repository. It verifies known installed source hashes, stages and runs tests, keeps backups under /root, starts only vtab-seo-google, and verifies public homepage, sitemap, dashboard health and unauthorized data boundary. It adds a dedicated systemd StateDirectory and scheduling environment override, not Google secrets or Nginx. A failure after installation triggers rollback. Sign in again after restart and refresh each new module. No website rebuild.

## Optional integrations (owner setup required)
Use the existing protected systemd EnvironmentFile or a restricted systemd drop-in; do not publish credentials in Git, Chat or shell history. The current service account/OS user must be able to read any files and systemd filesystem isolation must allow the approved locations.

- `PAGESPEED_API_KEY`: enable PageSpeed Insights API and use a server-side restricted key if quota requires one. Never put this key in frontend JavaScript.
- `SEO_SERVICE_ACCOUNT_FILE`: path to a service account JSON file with mode 0600 in the protected state directory, owned by the service user. Grant the service account restricted read-only Search Console property access and GA4 Viewer access. Enable the relevant APIs. OAuth dashboard login is independent; don't reuse the interactive Google client secret. The app obtains ephemeral scoped tokens on schedule; it does not save tokens.
- `SEO_CRM_AGGREGATE_FILE`: path to a protected file generated from your authorized CRM source. JSON array of exact reporting periods: `[{"startDate":"2026-11-20","endDate":"2026-12-17","enquiries":4,"qualified":2,"opportunities":1,"won":1,"attribution":"organic"}]`. All counts are nonnegative integers representing a consistent cohort. Only "organic" is treated as organic; other values are labeled all sources. The example values are illustrative, NOT company performance. The existing CRM schema/production endpoint is not verified; create an authorized aggregate export from CRM, not an unrestricted lead API. Do not include emails, names or phone numbers.
- `SEO_COMPETITOR_URLS`: up to five comma-separated owner-selected public HTTPS page URLs with no query strings or redirects. Configure only known public competitor hostnames (not private/loopback/metadata destinations). The comparison extracts page title, H1 and description, not rankings or traffic.
- `SEO_OLLAMA_MODEL`: name of a locally installed and approved model on 127.0.0.1:11434. Optional and never installs a model or starts an external LLM. Consider available RAM; no new model is required for deterministic opportunity recommendations.

To activate optional config, restart vtab-seo-google and verify respective reports. External email delivery requires selection and authorization of a notification service; no automatic email sent. Exact-date reports remain unavailable until each integration produces valid data.

## Validation checklist
1. Sign-in button opens official Google OAuth. Sign in as the existing authorized account; authenticated initial dashboard, Search Console and GA4 still work.
2. Realtime: verify returned activity, not necessarily external prospect traffic.
3. Growth: refresh 7/28/90 days; review query and market data and recommendations. Check missing rows and prior-position labels.
4. Funnel: mark generate_lead as key event; validate success/failure and consent in staging, with no dummy production submissions.
5. Run technical audit, inspect URLs, run mobile and desktop tests.
6. Capture snapshot, refresh history, export Excel, print management view to PDF. Verify schedule and transitions after 60 seconds. Check logs if unavailable.
7. Verify unauthorized API is blocked, public website unchanged, keyboard and mobile navigation. No ranking/lead guarantee.
