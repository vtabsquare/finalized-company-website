# VTAB Square consultation inbox

## Visitor experience

All pages remain public. On the home page or a service page a dismissible offer can appear after 30 visible seconds. It waits for other dialogs and analytics preferences. The footer always has Free consultation and Withdraw a consultation. Schedule a Demo also links to the shorter form. Demo submissions and WhatsApp conversations continue on their original routes.

The form accepts browser autofill. Only email and permission to follow up are required from the visitor. Topic and timeline have editable defaults. Consent applies to the specific enquiry, with no marketing subscription. Opening the form or signing in does not send a request. Device location needs both browser permission and an explicit inclusion checkbox. The displayed accuracy is an estimate. The network city in ordinary visitor alerts remains approximate.

## Deployment and checks

Use the pinned deploy-leads.sh from the same Git revision on the original DigitalOcean host, as root. It verifies the existing checkout and installed dashboard and alert modules, builds in temporary storage, runs tests, and backs up the current release. It restarts the dashboard, receipt reader and alerts, so sign in again after the update. No Google Ads, new server, DNS changes or new Telegram token are needed. The checkout stays on its current revision. Future builds must include this branch to preserve the feature.

The release checks HTTP access without generating enquiries. On a phone, try the form with location denied. Submit your own test request only if you want a real inbox entry, priority alert and possible GA4 conversion. Save the private code. Open Admin login → Lead inbox, review the request, update status, then use Withdraw a consultation in the website footer and refresh the inbox. Check that Telegram received only a priority, time and count for the request. Also verify ordinary navigation, the demo form and visitor alerts.

If the script fails after changes, it attempts to restore the old release automatically. Keep the printed backup path. Reverting code does not remove private data. Restore or re-enable the inbox promptly if there are active requests, so visitors can withdraw them. In the meantime handle withdrawals through the published email address after verifying the requester.

## Optional account autofill

Use separate public application registrations for visitors. Never reuse the private dashboard client or put a secret into this file. Sign-in here only helps populate editable fields and does not verify the resulting lead. Missing client IDs hide the relevant buttons.

* For Google Identity Services, register a web client with JavaScript origin https://www.vtabsquare.com and configure the consent audience for your intended visitors. The account button and One Tap prompt run inside the visitor-initiated window. Browser availability varies.
* For Microsoft Entra, register an app for accounts in any organizational directory. Add the single-page application redirect URI https://www.vtabsquare.com/seo-intelligence/consult/microsoft exactly. Use authorization code with PKCE and delegated openid, profile and email. Confirm the tenant permits the requested access.

Edit /etc/vtab-lead-intelligence/providers.env as root. Uncomment only the providers you have registered and put their public client IDs after the equals signs. Restart vtab-seo-google.service. Test each login in a fresh browser session, including cancellation, editing the returned name/email and declining location. Verify the separate administrator account still controls access. To disable a provider, comment its line again and restart the service.

## Operations and privacy

Contact records are stored in /var/lib/vtab-lead-intelligence/inbox.enc with a key delivered via systemd from /etc/vtab-lead-intelligence/lead.key. Keep a protected copy of the key apart from encrypted backups. Never print, paste or regenerate it for a populated inbox. The local store supports one dashboard process and up to 2,000 active records. Requests expire at 90 days and are purged on access and hourly. Follow the same retention policy for any external copies and backups. Deleted requests cannot recall messages already sent.

The separate events.log contains timestamps and fixed priority labels for up to two days. Telegram is a notification channel. Check the private inbox directly if the feed or Telegram is unavailable. It is intentionally impossible to reverse anonymous traffic reports into contact details. The consent-controlled GA4 event is generate_lead only after the new request is accepted. Maintain the site's privacy notice to cover these purposes, recipients, retention, withdrawal and any separate analytics or server logs.
