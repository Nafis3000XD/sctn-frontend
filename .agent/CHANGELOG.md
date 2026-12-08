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
