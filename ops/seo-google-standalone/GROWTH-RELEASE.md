# VTAB SEO growth release

This release has two independent deployment surfaces: the main Vite website, and the already-installed private SEO Google dashboard (loopback service). No OAuth credentials, allowed account, DNS configuration, lead endpoint, or user data need to be modified.

## New site functionality
- Poster-first mobile hero; video loads when requested. Desktop hero retained.
- Lazy demo/sandbox dialogs; valid light-theme CSS selectors.
- Four original technical guides, an Insights index, internal links, canonical metadata, and sitemap entries.
- International delivery copy on seven service pages. No overseas office, guaranteed ranking or invented customer results.
- Optional GA4 integration: initially disabled. Only the confirmed demo enquiry endpoint response or successful business notification from the Contact form triggers `generate_lead`. CTA clicks are separate.
- Enquiries via other mechanisms (direct email, chat, phone, other forms) are not automatically tracked as leads by this release.

## GA4 configuration (later, after owner approval)
1. Create a GA4 property and a web stream for https://www.vtabsquare.com/. Record the public G- measurement ID and numeric property ID.
2. For the web stream disable enhanced measurement (especially history-change pageviews and form interactions); the site sends explicit, sanitized pageviews and confirmed lead events. Review all existing analytics, cookie and privacy practices separately. The new opt-in is for GA4 only and does not change existing Supabase analytics. Review GA4's automatic collection and data redaction settings before enabling.
3. Add VITE_GA4_MEASUREMENT_ID=G-... to the existing website build environment, rebuild and deploy. A preference banner appears only when configured; visitors can decline and can revisit the choice from the footer.
4. Mark generate_lead as a key event, not demo_cta_click. Use DebugView/Realtime in a controlled staging test to confirm one lead event only after a successful submission, no lead event on a failed submission, no collection before consent, no form contents or PII, and no duplicate pageviews. Do not send synthetic enquiries to production.
5. Enable Google Analytics Data API for the dashboard OAuth project and grant the existing authorized Google account GA4 Viewer access. Set SEO_GA_PROPERTY_ID in /etc/vtab-seo-google.env; restart vtab-seo-google and reconnect Google with the analytics.readonly scope. Do not replace the OAuth client ID, secret or approved email.
6. The dashboard reads eventCount filtered to generate_lead by channel, separately from all GA4 key events. Event count / organic sessions is an event rate, not unique leads or CRM-qualified conversion. Missing or thresholded lead reports remain unavailable.

## Deployment safeguards
The original local dashboard hashes are:
- worker.mjs: 252acbf596c1d0cea187c2441f60290f56e7bc99582e234b4090da238a1bc664
- server.mjs: c19ed59080e5620743ff1529238e754aca2519ac4b0b52d8c5069521b493babf

Compare the live files with these expected values before deploying. If the worker differs, stop and reconcile rather than overwrite. The server is included for tests/reference only and must not be overwritten. Back up live dist and worker independently before publication. Copy website assets before HTML; do not delete currently referenced assets. Restart only vtab-seo-google after installing its worker. Verify the website, private health endpoint, actual authenticated dashboard, and access boundary. Keep backups and rollback if checks fail.

## Validation
Run: node --test scripts/seo-build.test.mjs ops/seo-google-standalone/server.test.mjs ops/seo-google-standalone/growth.test.mjs
Run the normal production build and lint. Verify browser navigation (Home, service pages, Insights, Back/Forward, demo modal, SEO dashboard), desktop and mobile PageSpeed reports. No ranking or lead guarantees. Submit only the XML sitemap in Search Console; inspect individual URLs using URL Inspection.
