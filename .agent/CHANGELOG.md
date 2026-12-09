# Change log

Append a dated entry for each durable change. Include affected areas, verification, and deployment or follow-up status.

## 2026-11-20

- Added frontend architecture, durable agent memory and handoff rules for the private source export. Runtime code and the deployed frontend configuration are unchanged.

## 2026-11-20 Docker and Vercel packaging

- Root Dockerfile builds Vite and serves it with Caddy. Vercel uses a configurable HTTPS API origin for same-origin API and media routing.
- The integration workflow includes a Docker stack smoke test. Vercel project creation is separate from this release.

## 2026-12-08 VM deployment source upload

- Uploaded the independent frontend component. Verified 57 backend and 32 frontend tests, both builds and frontend lint. Compose config and a native production-mode proxy, SQLite and assistant smoke test passed. The deployment was not run on a VM.

## 2026-12-08 Groq assistant update

- Identify Groq as the provider for general chat and remind users to keep personal details out of chat.
- Verified 89 tests, both builds, frontend lint, and a production request with a mocked Groq response. A live request needs an API key.

## 2026-12-08 Performance and cleanup

- Load the assistant upon first open and use the branded sidebar and favicon. Fetch admin data by page, refresh verifier grants only on the grants page, and stop background polling while hidden. Add admin correction alerts and keep delayed support replies scoped to their original conversation. Remove the unused Vercel CLI dependency and orphaned assets.
- Verified 92 local tests, type checks, lint, frontend build, and local browser flows. Live Groq was checked locally. A separate production-mode Caddy smoke test used a temporary SQLite database and a mocked Groq response. This branch is the paired GitHub source release.

## 2026-12-08 VM branch leftovers

- The optimized VM branch serves the SPA through Caddy. Removed the unused Netlify and Vercel rewrite files.
- Checked references against the current VM files.

## 2026-12-09 Hosted sign-in

- Match the sign-in reference, use the updated SCTN logo, and report server-side database status. Distinguish invalid credentials from API routing errors.
- Verified local unit tests, browser sign-in and error states, and a production-mode Caddy/SQLite smoke test. The optimized VM branch contains the source update.
