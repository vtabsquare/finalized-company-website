# VTAB Square ArchiVision

The studio uses DigitalOcean App Platform with a static sign-in page, a Functions authentication component and a dedicated Neon PostgreSQL project. No cloud AI keys are needed. Plans stay on the user's device. The browser encrypts new autosaves with an account-specific AES-GCM key provided over the signed-in session. Export editable JSON for backup. Downloaded files and old browser data from before sign-in was added may contain plaintext.

## Local development

Use Node.js 22.12 or newer. The local server runs a disposable in-memory database, prints a random local password at startup and binds to loopback only. Open http://127.0.0.1:4173 and use the local-admin ID.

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
