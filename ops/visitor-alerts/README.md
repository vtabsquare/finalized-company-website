# VTAB visitor alerts v2

Upgrade a paired v1 deployment with `bash upgrade.sh <reviewed-commit>` as root from a trusted checkout. The script expects the VTAB production repository at `/var/www/vtabsquare-company-website` and checks its version, the original service, and the website before publishing. It does not print or replace private.json. It stages the public app from the release and keeps the checked-out branch unchanged. Include the App.tsx change in future builds to keep single-page navigation signals.

The service sends the existing private chat these additional notifications.

- Country and approximate city using a local monthly [DB-IP City Lite database](https://db-ip.com/db/download/ip-to-city-lite), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It selects city and country only. A background thread downloads a public snapshot over HTTPS and retries after 12 hours. An older valid file stays usable. No visitor addresses go to the database provider. An IP may point to a proxy, VPN or mobile network gateway. A reverse proxy needs a correctly configured, trusted client IP in the dedicated Nginx log.
- Priority markets are IE, GB, AT, SG, NZ, US, BW, JM and ZA. High interest means a visit to one of five migration and Power BI service routes. It does not establish sales intent. Each page has its own 30-minute inactivity window. Telegram delivery prioritises leads and summaries, then high interest and target markets. The outbox retries with backoff and is capped at 500 pending messages.
- Daily reports at 21:00 India time cover the previous 24 hours ending at 21:00. Sunday reports cover seven such windows, compared with the previous seven complete windows when available. Counts are approximate sessions. Unknown locations are separate from visits outside India. Counters stay local for about 28 days. Startup skips past web traffic. Downtime can miss visits. The first summaries show partial coverage. At most seven days of missed summary times are replayed. Queued sends can repeat if interrupted immediately after delivery.
- The network-isolated receipt reader watches the last 512 KiB and 24 hours of the website's existing /var/log/vtabsquare-lead-events.log. A line must have a timezone-bearing ISO timestamp, a pipe and an exact event type. enquiry_received counts a received demo or enquiry request. demo_booked or booking_confirmed records an actual confirmed appointment. Topics and fields are discarded. A browser success beacon paired with a recent successful POST is advisory only when the server log is inaccessible. Email clicks alone cannot confirm delivery. Check the server log integration using an authorised test submission. No person or form details are required in chat.
- The website does not reserve appointments. If no scheduler writes a confirmed event, run the following once after a human actually confirms a meeting. Replace the reference with a unique, nonpersonal booking code. Reusing the same reference is idempotent. Use a single source per appointment. The manual command stores only a reference digest and file timestamp locally, retained until removed by the operator.

```bash
python3 -I -B /opt/vtab-visitor-alerts/v2/receipts.py booked DEMO-2026-001
```

## Operations

Review your privacy notice for server log processing, approximate locations and private Telegram alerts before deploying. The visitor fingerprint exists only in memory. Public route names, coarse device and referral labels, IST timestamps and approximate locations can appear in queued messages and in the Telegram chat. Limit chat access and configure retention. For production status use these commands.

```bash
systemctl is-active vtab-visitor-alerts vtab-receipts
journalctl -u vtab-visitor-alerts -n 15 --no-pager
```

Inspect for a ready database and enquiry log availability. Test a fresh public visit, an internal transition to a priority service, then an authorised test request. Do not count a click as a confirmation. Existing GA4 consent and credentials stay unchanged. To stop both services use `systemctl stop vtab-visitor-alerts vtab-receipts`. To roll back a successful installation, stop both services, move only the v2 drop-in and vtab-receipts.service out of /etc/systemd/system, reload systemd and start vtab-visitor-alerts. The v1 script and pairing remain intact. Restore the printed backup's dist directory with rsync if still on this release. Do not restore over newer deployments.

## Location repair

On a v2 server, run the reviewed repair-geo.sh with its full Git commit as argument. This checks the installed files, retains a private backup of two code files, installs the updater and restarts only the visitor service. The in-memory session window resets. No new pairing or website rebuild is needed. The repair reports success only after testing real local IPv4 and IPv6 records. A city name may still be unavailable for some addresses.

First try current and previous monthly [DB-IP City Lite](https://db-ip.com/db/download/ip-to-city-lite) snapshots. If both fail, use the separate IPv4 and IPv6 DB-IP Lite files converted by [sapics/ip-location-db](https://github.com/sapics/ip-location-db), verified against the SHA-256 published with each release. Only dataset names are requested. These data are provided under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Geo status lines show provider, error category and status without a raw exception, credentials, visitor IP or signed URL. If no database is usable or coverage is partial, retry after 5 minutes, doubling up to 12 hours. Check healthy datasets every 12 hours.
