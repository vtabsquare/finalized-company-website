# Global organic SEO and lead generation — v3
This release introduces the private International SEO tab while preserving the prior V2 dashboard, authorization, saved reports, Google identity, GA4 setup and public website. It does not create an Ads account, campaign, billing profile, or subscription.

## Operation
1. Sign in to the existing private dashboard. Select International SEO.
2. Choose Ireland, United Kingdom, Austria, Singapore, New Zealand, United States, Botswana, Jamaica or South Africa, and 7/28/90 days. Select Refresh market. Start with Ireland and the UK.
3. Inspect actual country-filtered GSC results, independently filtered GA4 organic sessions and enquiry events, exact seed matches and ranking pages.
4. Export the suggested keyword worklist as CSV. Open the provided Google Trends research links; relative interest is not search volume. Record findings and prioritize content updates. Do not claim local offices or publish near-duplicate local pages.
5. Review the content briefs and weekly actions. Confirm qualified leads and revenue against CRM independently.

## Data and boundaries
- Search Console uses the already verified domain property; finalized period, individual country filters using alpha-3 codes, no query restriction on totals, 1,000 query and page rows requested per report. Prior period comparison uses the same length. Google does not guarantee all rows and may omit anonymized queries. The UI displays up to 100 prioritized queries and 50 ranking landing pages.
- GA4 uses the existing configured property and read-only scope, countryId alpha-2, Organic Search session channel, separate sessions and event count requests. Dates lag one day; data may still be processing. Event rates are not conversion probability, unique customers or qualified leads.
- Empty successful reports and unavailable/thresholded data are distinguished. Seed keyword metrics are exact observed query matches, not global search volume. Blank seeds mean no reported match. No automatic competitor-volume claims or paid API.
- Suggested regional positioning and content briefs require business review. Offshore data engineering needs offering verification and a dedicated page assessment. No public content is published by this dashboard-only release.
- No automatic indexing, link buying, scheduled outbound messages or lead submissions. Existing optional CRM and AI integration are unchanged.

## Deployment
On the existing Droplet, use the pinned release commit and deploy-v3.sh. The script stages source, validates Node syntax, runs all tests, verifies the installed V2 baseline, copies only worker.mjs and international.mjs, restarts vtab-seo-google, then tests health, private login, unauthenticated API rejection, homepage and sitemap. It restores the previous worker and removes the new module if checks fail. The existing OAuth configuration, server.mjs, systemd configuration, website source/build and report data are untouched. Manual authenticated live testing is required after deployment.
