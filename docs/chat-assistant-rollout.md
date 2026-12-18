# Website assistant: how it works and how to go live

The chat window on the website (`src/components/AiChatBot.tsx`) sends each question to `/api/chat`. A small Node service answers it using the site's own content and a Gemini model. Nothing about the assistant runs in the browser except the chat window.

## How it answers

1. **Knowledge from the site itself** (`server/chat/knowledge.ts`)
   - Products and Power BI dashboards are read live from the Supabase `products` table every 10 minutes, with the site's wording applied (`src/data/plainSummaries.ts`) and each product's "See details" story (`src/data/productStories.ts`, including text edited from the admin `storyData`).
   - Services come from `src/data/services.ts`; company facts from `src/data/contentData.ts` and `server/chat/companyFacts.ts` (offices, email, phone, pricing policy, FAQs).
   - Answers the team has approved in `chat_learned_answers` are added on top.
   - So when a product or service changes on the website, the assistant knows it too. Only `companyFacts.ts` must be updated by hand if the footer contact details change.
2. **Finding the relevant content**: each question is matched against that knowledge; the best eight pieces, plus the full product list, go to the model.
3. **The model's answer** (`server/chat/assistant.ts`): Gemini returns a structured reply: the answer, up to three buttons (open a product, book a demo, open a page, show contact details), follow-up suggestions, and a confidence level. Every button and link is checked against the real catalogue and site pages; anything else is removed.
4. **Rules the model follows**: company facts only from the site content; no prices, invented figures, clients or certifications; general technical questions answered briefly; unrelated questions answered politely and steered back; requests for a person or a quote get the demo form and contact details.
5. **Without AI**: if `GEMINI_API_KEY` is missing or the model fails, the assistant still answers from the site content (direct answers for pricing, contact and careers; otherwise the best-matching products and services with buttons).

## How it learns

| What | Where | When |
| --- | --- | --- |
| Every question and answer, with emails and phone numbers removed | `chat_messages` | Each message |
| Thumbs up or down on an answer | `chat_feedback` | When a visitor clicks |
| Draft answers for questions it handled badly (low confidence, sent to a person, or thumbs down), grouped | `chat_learned_answers`, status `pending` | Weekly job |
| Approved answers used in replies | `chat_learned_answers`, status `approved` | Within 5 minutes of approval |
| New or changed products and services | Supabase `products` and the site's data files | Within 10 minutes, or at the next deploy |

The weekly job (`npm run chat:learn`) emails a summary: number of conversations, share of low-confidence answers, ratings, top topics, and the new drafts. To approve a draft, open `chat_learned_answers` in the Supabase table editor, correct the answer if needed, and set `status` to `approved`. Drafts that begin with `NEEDS TEAM INPUT:` need the team to write the answer.

A visitor's message never changes what other visitors are told until a person approves it. This keeps the assistant from repeating mistakes or claims nobody checked.

## Go-live steps

1. **Create the tables**: run `supabase/chat_assistant_tables.sql` once in the Supabase SQL editor.
2. **Server environment** (the server's `.env`, never a `VITE_` variable):
   ```
   GEMINI_API_KEY=...                 # from Google AI Studio; keep it server-side
   CHAT_MODEL=gemini-flash-latest     # optional
   CHAT_ALLOWED_ORIGINS=https://www.vtabsquare.com,https://vtabsquare.com
   SUPABASE_SERVICE_ROLE_KEY=...      # stores chat logs, reads approved answers
   VITE_SUPABASE_URL=... / VITE_SUPABASE_ANON_KEY=...   # already present; used to read products
   CHAT_REPORT_TO=Information@vtabsquare.com
   BREVO_API_KEY=... / BREVO_SENDER_EMAIL=...           # for the weekly email (server-only key)
   ```
3. **Install and check**: `npm install`, then `npm run chat:test` (and `npm run chat:test -- --live` once the key is set).
4. **Run the service** with a restricted user and systemd, like the lead API:
   ```
   [Service]
   WorkingDirectory=/srv/vtab-site
   ExecStart=/usr/bin/npm run chat:server
   Restart=always
   EnvironmentFile=/srv/vtab-site/.env
   ```
   It listens on `127.0.0.1:4318` only (`VTAB_CHAT_PORT` to change).
5. **Nginx**: proxy the assistant's paths to it, before the SPA fallback:
   ```
   location = /api/chat          { proxy_pass http://127.0.0.1:4318; proxy_set_header X-Real-IP $remote_addr; proxy_read_timeout 40s; }
   location = /api/chat/feedback { proxy_pass http://127.0.0.1:4318; proxy_set_header X-Real-IP $remote_addr; }
   ```
   Do not expose `/api/chat/health` publicly; check it on the server with `curl http://127.0.0.1:4318/api/chat/health`.
6. **Weekly learning job**: `0 6 * * 1 cd /srv/vtab-site && npm run chat:learn` (cron), or a systemd timer.
7. **Deploy the website build** (`npm run build`). Until steps 4 and 5 are done, the chat window shows a polite message with the email and phone number instead of answers.

## Local testing

`npm run dev` serves `/api/chat` from the same code through Vite (`vite.config.ts`). To avoid writing test chats to the live database, set `CHAT_LOGGING=off`.

## Limits and costs

- Per visitor: 8 messages a minute, 60 an hour; messages up to 1,500 characters; the last 12 turns are sent to the model.
- Each answer is one model call with roughly 5,000 to 8,000 input tokens. Check current Gemini pricing and set a budget alert in Google Cloud.
