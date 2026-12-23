# VTAB Square product agent

The public launcher loads the agent on first use. It reads the same product stories, recorded media and live product records as the product pages. The separate Power BI QA service uses its service description. Do not link the general QA-AI web and Windows video to that service.

## Runtime

- The existing /api/chat service handles open questions and /api/chat/feedback accepts ratings. Follow docs/chat-assistant-rollout.md for its deployment. The server's bundled catalogue now includes the additional published stories when the database and cache are unavailable. The static release leaves the running backend untouched. Include server/chat/knowledge.ts and src/data/agentProducts.ts together in the next chat service release. The browser also uses the expanded catalogue when that service is unavailable.
- The visitor selects a product, enters contact details and consent, reviews the request, then explicitly submits it. Only a positive received result from /api/enquiry advances the flow. A separate challenge and submission to the existing /seo-intelligence/consult/ routes add the contact, topic and project timing to the private inbox. The selected product, notes and preferred appointment are sent in the enquiry. Inbox failures do not resend the enquiry. The visitor can withdraw the inbox record using the receipt. This does not cancel a Microsoft meeting.
- For live scheduling, configure a published Microsoft Bookings page with a Teams-enabled service and actual staff availability. Supply its public embed URL in VITE_MICROSOFT_BOOKINGS_URL at build time. VITE_BOOKINGS_SERVICES optionally contains a JSON map from catalogue ID to that product's public Bookings service URL. Use only public URLs. Never put secrets in VITE variables. Verify frame-src and media-src against the site policy before rollout.
- With no valid scheduling link, the form requests a preferred date and local time. Staff confirm the slot. With a link, the visitor chooses a slot inside Bookings after enquiry delivery. Only Microsoft confirms the reservation. There is no browser-side assumption of success or cross-origin scraping. If embedding is blocked, use the separate Bookings link.
- Savings estimates use visitor inputs and stay on the device. Time released is valued at the visitor's hourly rate. Other operating savings must exclude the same labour. One-time benefits and costs count once. Zero total cost leaves ROI undefined.

## Verification

Use the website's normal dependencies. The browser suite additionally needs Playwright with Chromium and ffmpeg. Set CHROMIUM_PATH if using a separate Chromium installation. Run with no production credentials or Bookings settings for the first build.

```sh
npm run build
SEO_DIST_PATH=dist node --test scripts/*.test.mjs ops/seo-google-standalone/leads.test.mjs
CHAT_SEMANTIC_SEARCH=off CHAT_LOGGING=off node --import tsx scripts/testChatAssistant.ts
node --import tsx scripts/agent.browser.mjs
VITE_MICROSOFT_BOOKINGS_URL=https://outlook.office.com/book/agent-test/ node_modules/.bin/vite build --configLoader runner --outDir dist-test-calendar
TEST_BOOKINGS=1 node --import tsx scripts/agent.browser.mjs
```

The browser test uses local chat retrieval and a disposable lead store. It intercepts outbound requests, substitutes a sample video and calendar, and simulates enquiry delivery and rejection. Never publish dist-test-calendar.

## Existing DigitalOcean website

Use the exact release commit, based directly on the borderless panel commit. The release script rebuilds the pre-patch baseline in a temporary folder, checks live HTML, JavaScript, CSS and sitemap, then stages only the approved changes. It accepts the documented borderless CSS patch. On any unexpected drift, investigate before proceeding. Do not rebuild from the server's main checkout. Do not reset local files.

Run the release script with the release SHA and optional second argument --check to stage without publishing. With the SHA alone it backs up dist under /root, publishes versioned assets before HTML, downloads affected routes and chunks, and restores the previous HTML on failed verification. Old assets remain available. To roll back later, restore only the backed-up HTML using rsync from the printed backup directory. No service or account changes are included.

After release verify the live agent on desktop and mobile. Confirm the public API responses, product recordings, private inbox and Microsoft scheduling in a controlled end-to-end test before promising Teams availability.
