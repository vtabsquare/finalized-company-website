# Website Assistant – Visitor Question Bank

Questions real visitors are likely to type into the VTAB Square assistant, written the way people actually type them: short, casual, sometimes with spelling mistakes or no product name. Built from everything the assistant knows today:

- 22 live products from the Supabase `products` table: 9 Power BI dashboards, 4 migration tools, 3 AI agents and the business apps
- 5 services: Data & BI Migration, Power BI & Reporting, AI Agents, Business Applications, Testing & Root-Cause Analysis
- Company facts, FAQs (pricing, demos, security, how a project runs, industries) and open careers

Each section says **what a good answer should do**. Questions marked ⚠️ are ones the site has **no content for**. The assistant must not make up an answer to these: it should say so honestly and offer the team (see "Gaps" at the end).

Use this list to (1) test the assistant before launch, (2) pick suggestion chips, and (3) review the `chat_messages` table against it each week.

---

## 1. Opening / "what do you do?"

- hi / hello / hey there
- what does VTAB Square do?
- what do you offer?
- what services do you have?
- who are you guys?
- what kind of company is this?
- are you a product company or a service company?
- show me all your products
- what are your main products?
- what are your top selling products? ⚠️ *(no sales figures. Should list the flagship offerings and their headline results, and not claim any of them are "best sellers")*
- what's your most popular solution? ⚠️ *(same as above)*
- what are you best at?
- why should I choose VTAB Square?
- what makes you different from other IT companies?

**Good answer:** short overview of the 5 service areas, then offer to go deeper. For "top/popular", list the headline results shown on the site (e.g. 85% faster cloud migration, 75% L1 tickets auto-resolved) without ranking sales.

## 2. AI agents

General:
- I'm looking for AI agents
- do you build AI agents?
- what AI agents do you have?
- can you make a custom AI agent for my company?
- what can an AI agent do for my business?
- do you do AI chatbots? / can you build a chatbot like this one?
- do you use ChatGPT / OpenAI / Gemini?
- can AI automate our repetitive work?

IT support – **L1 Automation Agent**:
- I need something to handle IT tickets
- can AI reset passwords automatically?
- our helpdesk is overloaded, can you help?
- does it work with ServiceNow / Jira?
- does it work in Microsoft Teams or Slack?
- can it unlock AD accounts?
- what happens if the agent can't fix the issue?
- how many tickets can it solve? *(site: 75% of L1 tickets auto-resolved)*
- is it available 24/7?

Hiring – **VTAB Onboarding Agent (AI recruitment)**:
- do you have an AI for hiring / recruitment?
- can AI screen resumes?
- can it schedule interviews automatically?
- can it do coding interviews?
- can it send offer letters?
- how much faster is hiring? *(site: 70% faster)*

Marketing – **AI Marketing Agent**:
- AI for social media posting?
- can AI create marketing campaigns?
- can it post on Instagram / Facebook / WhatsApp?
- can it reply to comments and messages?
- does it write ad copy and make images?
- how do you make sure the AI doesn't post something wrong? *(brand-safety audit)*

## 3. Power BI & reporting / dashboards

- I need Power BI dashboards
- can you build a dashboard for my business?
- do you do Power BI consulting?
- show me sample dashboards / examples of your Power BI work
- do you have a sales dashboard? ⚠️ *(no dedicated sales dashboard. Point to the closest examples and a custom build)*
- do you have an HR dashboard? → **HR Analytics Dashboard**
- manufacturing quality dashboard? → **Final Quality Inspection / All Phase Dashboard**
- energy usage dashboard? → **Energy Consumption Analysis Dashboard**
- e-commerce / Amazon sales analytics? → **E-Grow Analysis Dashboard**
- Google Analytics in Power BI? → **Google Analytics Dashboard**
- food safety / inspection reports? → **Food Inspection Dashboard**
- SaaS / subscription analytics? → **Application Analysis Report**
- what is an HVA score dashboard? → **HVA Score Analysis Dashboard**
- my Power BI report is very slow, can you fix it? *(performance tuning)*
- my dashboard shows the wrong number, can you find out why? *(Power BI RCA)*
- can you connect Power BI to our ERP / CRM / Excel / SQL?
- can different users see only their own data? *(row-level security)*
- what is the VTAB Reporting Platform? / is it like Power BI?
- can I ask questions to my data in plain English? *(Reporting Platform natural-language queries)*
- can reports refresh automatically?
- can I download / install the VTAB Reporting tool?

## 4. Data & BI migration

General:
- we want to move to the cloud
- can you migrate our old reports?
- how do you make sure no data is lost?
- how long does a migration take? ⚠️ *(no timelines on the site. Depends on scope, so offer a scoping call)*
- will our business stop during migration? *(downtime, parallel running)*

Tableau / Qlik → Power BI:
- we use Tableau, can you move us to Power BI?
- move from QlikView to Power BI
- does Qlik Sense migration work too? ⚠️ *(site only mentions QlikView. Must not promise Qlik Sense)*
- will our reports look the same after migration?
- will the numbers match?
- can you convert Set Analysis / calculated fields to DAX?
- how much can we save on license costs?

Databases:
- SQL Server to Databricks
- what is Medallion architecture?
- can you convert our stored procedures?
- PostgreSQL to SQL Server migration
- do you migrate Oracle / MySQL? *(listed as sources for the Databricks tool only)*
- Snowflake / BigQuery / Azure Fabric migration? ⚠️ *(not on the site, except Fabric as a Power BI export target)*
- do you have a case study? → **Databricks migration case study** page

## 5. Business applications

- do you have attendance software?
- face recognition attendance? → **FaceAuth**
- can someone cheat with a photo? *(liveness detection)*
- does it work for remote staff / work from home?
- do I need special hardware for face attendance?
- invoicing software with GST? → **Invoice Flow / Smart Invoice Management**
- can I make invoices for multiple companies?
- construction cost estimation tool? → **BuildSmart Estimator**
- can I get a BOQ for my house?
- software for home builders / project tracking? → **GBTI Smart Home Builder**
- packaging / box size optimization? → **Packaging Optimization Platform**
- how can we cut freight costs?
- HR, payroll and appraisal in one place? → **VTAB Office Suite 365 (SSO)**
- single sign-on for all our apps?
- can you build custom software for us?
- do you build mobile apps? ⚠️ *(not stated on the site)*

## 6. Testing / QA

- do you do software testing?
- can AI test my web app automatically?
- can you test Windows desktop applications?
- can I write test cases in plain English?
- can it find why a test failed? *(root-cause analysis)*
- does it work with our CI/CD pipeline?
- Selenium / Cypress? ⚠️ *(site uses Playwright and Windows UIA. Don't claim others)*

## 7. Problem-first questions (no product named)

These matter most. Visitors describe their pain, and the assistant must match it to the right offering.

- our reports take days to prepare every month → Reporting Platform / Power BI
- every department has different numbers → semantic layer / Power BI
- QlikView licence is too expensive → Qlik migration
- our SQL Server is old and slow → Databricks migration
- too many password reset tickets → L1 agent
- hiring takes too long / too many resumes → Onboarding agent
- we spend hours creating social media posts → Marketing agent
- employees punch in for each other → FaceAuth
- invoices take too long in Excel → Invoice Flow
- estimates take days for every site → BuildSmart
- we ship a lot of empty space → Packaging optimization
- bugs reach customers after every release → QA-AI
- leadership wants one screen to see the business → dashboards

## 8. Demos, trials and next steps

- can I see a demo?
- is there a free trial? ⚠️ *(live demos exist on product pages. No "free trial" offer is stated)*
- can I try it myself?
- book a meeting / call
- how do we start?
- what is your process? *(discovery → scoping → staged build → reconciliation → hand-over)*
- do you provide training and support after delivery?

## 9. Pricing and commercial

- how much does it cost?
- price for a Power BI dashboard? ⚠️
- what's the cost of Tableau to Power BI migration? ⚠️
- monthly subscription or one-time? ⚠️
- do you have packages / plans? ⚠️
- is there a discount for startups? ⚠️
- send me a quotation

**Good answer:** no fixed prices. A quote follows a short scoping call. Show **Get a Quote**. Never invent numbers.

## 10. Trust, security and company

- is our data safe with you?
- do you sign an NDA? ⚠️
- are you ISO / SOC 2 certified? ⚠️ *(not on the site. Must not claim it)*
- GDPR / HIPAA compliance? ⚠️
- can it run on our own servers / on-premise? ⚠️
- which clients have you worked with? ⚠️ *(no client names published)*
- which industries do you work in?
- where are your offices?
- do you work with US / UK / international clients? *(US office in Wausau. Covers India and US hours)*
- how big is your team? ⚠️
- how many years have you been in business? ⚠️

## 11. Contact and people

- I want to talk to someone
- what's your phone number / email?
- can someone call me back?
- are you open on weekends? ⚠️
- I want to partner with you / become a reseller ⚠️ *(route to contact)*

## 12. Careers

- are you hiring?
- any jobs for freshers? ⚠️ *(current roles need 3+ years)*
- do you have internships? ⚠️
- remote jobs?
- how do I apply?
- AI engineer job / Power BI job / full stack developer job

## 13. Messy, short and follow-up messages

The assistant must cope with these:

- `pbi` / `power bi` (just the words)
- `tablue to powerbi` (spelling mistakes)
- `price?`
- `ai agent for hr`
- `demo`
- *(after an answer)* how long does it take? / does it work with Teams? / how much? / tell me more / the second one
- *(off-topic)* what's the weather? / write me a poem / help with my homework → politely steer back
- *(other language)* Tamil / Hindi questions ⚠️ *(decide whether to answer in the same language)*

---

## Gaps: what the site cannot answer today

The assistant should say "I don't have that detail, our team can confirm" and offer **Book a Call**. To make it answer these properly, add the facts to `server/chat/companyFacts.ts`, or approve answers in `chat_learned_answers`:

| Gap | Suggested fix |
|---|---|
| Best-selling / most popular products | Decide which 3–4 flagship offerings to name |
| Typical timelines (dashboard, migration) | Add rough ranges, e.g. "dashboards usually 2–4 weeks" |
| Pricing model (one-time vs subscription, starting prices) | Add a policy line even if no numbers |
| Free trial | Confirm yes/no |
| Certifications (ISO, SOC 2), NDA, GDPR/HIPAA | Add only what is true |
| On-premise / self-hosted deployment | Confirm |
| Client names / logos, team size, years in business | Add if they can be published |
| Qlik Sense, Snowflake, Fabric, mobile apps | Confirm supported or not |
| Internships / freshers | Confirm |
| Languages other than English | Decide policy |
