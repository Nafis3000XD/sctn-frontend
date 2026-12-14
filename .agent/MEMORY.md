# Frontend memory

- The integrated repo is [sctn-web](https://github.com/Nafis3000XD/sctn-web). This repo exports its `frontend/` directory. The current public site is [SCTN on Render](https://sctn-web-hw6f.onrender.com).
- Browser API paths are relative. The Vite dev proxy forwards API, uploads and health to the local backend on port 3000. See the backend contract before changing them.
- Citizen profile correction entry points open the assistant instead of editing official fields directly. Drafts are tab-scoped, resume after reload when the assistant is opened, and clear on successful submit, discard, or logout. Passwords and verification grants are never placed in draft storage.
- Admin and citizen share `ChangeRequestsView`. The admin may accept or decline. Citizen receives status and notification.
- Shared status badge is present on sign-in, registration and the dashboard navbar.

- 2026-11-20 deployment packaging. Root Dockerfile builds Vite and serves it with Caddy. Vercel uses a configurable HTTPS API origin for same-origin API and media routing. See [deployment setup](DEPLOYMENT.md).

- 2026-12-05. The Support Box and citizen profile expose the name spelling flow. Bangla and English intent matching is local and the direct action works without AI. The Change Requests pages track name requests and list only assigned cases for reviewers. Approval displays a source update as pending until confirmed.

- Jinix snapshot includes the supplied logo and a floating SCTN AI launcher beside Need Help.
