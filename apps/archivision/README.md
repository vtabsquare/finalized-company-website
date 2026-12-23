# VTAB Square ArchiVision

Independent static 2D to 3D floor plan studio. This directory is the build context. It does not require the company website server or any cloud AI keys. Use Node.js 22.12+ and npm.

    npm ci --include=dev
    npm test
    npm run build
    npm start

For DigitalOcean App Platform use a static site with source directory /apps/archivision, branch archivision-live and output directory dist. Serve the contents of dist at the domain root with JS MIME types for .js and .mjs. The production build includes the English OCR worker and data so the user's plan is processed in their browser. The current project is stored in that browser only. Export editable JSON for backup.

Select Import plan and try the included 40 × 30 ft example. Review wall detection, calibrate against a known dimension and select Read text & dimensions. Confirm labels and use Find rooms & furnish. Use 2D Plan for corrections, 3D View to orbit and Walkthrough to move with WASD. Line detection is limited to horizontal and vertical segments. Door and window placement is manual. All dimensions and cost calculations must be checked. This is a visual planning tool.

## Guided conversion and output

Select **Build furnished 3D home** on the image review screen to run local OCR, region detection and furniture placement. Unknown room types and door positions are guesses and should be manually reviewed. Open the inspector to play a guided walkthrough, capture video or render an interior. The tour visits up to 40 named stops on the current level. It chooses an entrance near the perimeter and fades across unconnected rooms. Motion considers walls and may pass through furniture. Choose Export to SketchUp for COLLADA 1.4.1 with independent wall and object groups. Use SketchUp's File > Import, then save to SKP. Materials are approximated with solid colours. The room still is a CPU ray trace of the project geometry, with simplified diffuse lighting and materials. Browser video recording requires MediaRecorder and canvas capture support.
