# VTAB SpaceWalk

The studio uses DigitalOcean App Platform with a static sign-in page, a Functions authentication component and a dedicated Neon PostgreSQL project. No cloud AI keys are needed. Plans stay on the user's device. The browser encrypts new autosaves with an account-specific AES-GCM key provided over the signed-in session. Export editable JSON for backup. Downloaded files and old browser data from before sign-in was added may contain plaintext.

## Design with Mira

Select the sparkles button in the studio or choose **Design with Mira** from the project menu. The assistant uses local rules. It has no model API, usage fees or network calls. Clients and administrators use the same studio tools.

- **Current plan** reviews the active floor, stages suitable labelled rooms and proposes a project-wide finish, paint and lighting palette. Existing walls and furniture coordinates stay fixed. Compare the proposal with the original before applying.
- **New concept** drafts a single rectangular floor with 1–4 bedrooms, 1–3 shared baths and an optional study or pooja room. Use the buildable footprint in feet, excluding setbacks. Try “North-facing 30 × 50 ft, 3 BHK, two baths and a study”, then “Bigger bedrooms” or “Make it coastal”. Check the settings to see which details were recognised. Use 2D to read labels and 3D to orbit.
- Ask “How big is the kitchen?”, “What can I improve?” or “Compare layouts”. Questions cover a limited set of design topics. The responses use project geometry and approximate furniture bounds.
- **Save original** and **Save proposal** download separate editable JSON projects. Applying a new concept replaces the autosaved project. Use Undo in the current session to revert.

These are illustrative layouts. The assistant does not check building regulations, site access, structural feasibility, Vastu, door swings or accessible circulation. Review the plan with a qualified local architect before construction.

## Administrator sign-in approval

A correct administrator password starts a five-minute request. Gmail receives a review link. The owner must compare the request reference and device with the waiting browser and explicitly approve or deny the request. Opening the link never grants access. Do not forward it. The requesting browser alone can redeem an approved request, once. Clients keep the existing login flow. An active session stays valid until sign-out, expiry or an account version change.

On an existing installation, apply api/approvals.sql once as the database owner before deploying. Fresh installations use api/schema.sql, which already includes these tables and grants. Configure ADMIN_APPROVER with the owner's confirmed Gmail address and RESEND_API_KEY with a sending-only key restricted to the verified sending domain. Set both as encrypted variables on the accounts function component at build and run time. Keep email link tracking disabled. Do not set these values on the public static site or commit them. Verify delivery to the confirmed mailbox first. Missing configuration or send errors leave new administrator sign-ins blocked. Restore delivery settings in the hosting console if a mailbox or sender changes. Do not disable the approval check.

After six approval requests in 15 minutes further requests are rate limited. Decisions are recorded in av_audit. Approval links and browser challenges are stored as hashes. For a new origin, update both the application origin and the approval email link host.

## Local development

Use Node.js 22.12 or newer. The local server runs a disposable in-memory database, prints a random local password at startup and binds to loopback only. Open http://127.0.0.1:4173 and use the local-admin ID. The local terminal prints a development-only review link after password verification. Open it in a second tab, compare the reference and approve to continue. No live emails are sent by the local server.

    npm ci --include=dev
    npm ci --prefix api/packages/studio/access
    npm run build
    npm test
    npm start

## Deployment

The release branch is archivision-live. Build the studio and commit the generated api/packages/studio/access/studio.json with every studio change. seal.js moves the module out of the public dist directory. Deploy both components at the same revision. The static source directory is /apps/archivision with output dist. The functions source directory is /apps/archivision/api with the /api prefix stripped by ingress. Keep DATABASE_URL in a scoped encrypted function environment variable. The allowed production origin is fixed in the handler. Do not publish a development server, raw Vite build, database credentials or a password seed.

For a fresh installation create an isolated database and restricted login role av_app, then apply api/schema.sql as owner. Provision the single owner by inserting a normalized login, a scrypt hash from password.js, admin=true and a random vault from token() via parameterized SQL. Keep rotate enabled. Never log a real password. For owner recovery, a database operator can replace the hash, increment version and require rotation. Preserve the vault so existing saves remain readable. Session limits are 30 minutes inactive and 8 hours absolute. Temporary sessions expire in 10 minutes. The authenticated browser rechecks permissions every minute.

## Working with a plan

Select Import plan and try the included 40 × 30 ft example. Review wall detection, calibrate against a known dimension and select Read text & dimensions. Confirm labels and use Find rooms & furnish. Use 2D Plan for corrections, 3D View to orbit and Walkthrough to move with WASD. Line detection is limited to horizontal and vertical segments. Door and window placement is manual. All dimensions and cost calculations must be checked. This is a visual planning tool.

## Guided conversion and output

Select **Build furnished 3D home** on the image review screen to run local OCR, region detection and furniture placement. Unknown room types and door positions are guesses and should be manually reviewed. Open the inspector to play a guided walkthrough, capture video or render an interior. The tour visits up to 40 named stops on the current level. It chooses an entrance near the perimeter and fades across unconnected rooms. Motion considers walls and may pass through furniture. Choose Export to SketchUp for COLLADA 1.4.1 with independent wall and object groups. Use SketchUp's File > Import, then save to SKP. Materials are approximated with solid colours. The room still is a CPU ray trace of the project geometry, with simplified diffuse lighting and materials. Browser video recording requires MediaRecorder and canvas capture support.
