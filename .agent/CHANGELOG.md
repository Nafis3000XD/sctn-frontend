# Change log

Append a dated entry for each durable change. Include affected areas, verification, and deployment or follow-up status.

## 2026-11-20

- Added frontend architecture, durable agent memory and handoff rules for the private source export. Runtime code and the deployed frontend configuration are unchanged.

## 2026-11-20 Docker and Vercel packaging

- Root Dockerfile builds Vite and serves it with Caddy. Vercel uses a configurable HTTPS API origin for same-origin API and media routing.
- The integration workflow includes a Docker stack smoke test. Vercel project creation is separate from this release.

## 2026-12-05 Name spelling correction workflow

- Added the direct and Support Box name correction paths, passkey enrollment and verification, citizen tracking, and a scoped admin review queue. Added a configurable Vite development API origin for local testing.
- Verified frontend lint, production build, 15 Vitest tests, and a local Chromium run through the citizen and reviewer portals with a virtual WebAuthn authenticator. Changes are local to the Desktop export.

## 2026-12-14 Jinix release snapshot

- Jinix snapshot includes the supplied logo and a floating SCTN AI launcher beside Need Help. The live release was verified during deployment. Jinix is suspended at publication, so the current host could not be read again.
