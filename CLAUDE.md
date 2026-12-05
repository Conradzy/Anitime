@AGENTS.md

# AniTime project guidance

Updated December 6, 2026. This file describes the repository and the current
local workspace. The recent changes listed below are local implementation work;
publishing this document does not publish those source files or assets.

## Project and commands

AniTime is a farm-to-buyer produce marketplace built with Next.js App Router
16.3.5, React 19.2, strict TypeScript, CSS Modules, and Prisma 7.10 with the
PostgreSQL adapter. Run commands beside `package.json` (the nested `anitime/`
directory in the laptop workspace, but the root of the GitHub repository).
Read the installed Next.js guides under `node_modules/next/dist/docs/` before
changing framework code, as required by `AGENTS.md`.

- `npm install`: install dependencies and copy Cesium runtime assets.
- `npm run dev`: start local development.
- `npm run lint`: run ESLint.
- `npm run build`: create the production build; `npm start` serves it.
- `npx prisma migrate deploy --config prisma7.config.ts`: apply committed migrations.
- In PowerShell, use `npm.cmd` / `npx.cmd` if execution policy blocks `.ps1` wrappers.
- To build while a dev server is running in PowerShell:
  `$env:NEXT_DIST_DIR='.next-build'; npm.cmd run build`.
  Use that same `NEXT_DIST_DIR` when serving the separate build.

Pages and API handlers live in `app/`; reusable UI and CSS modules in
`components/`; services and domain logic in `lib/`; schema and migrations in
`prisma/`; static assets in `public/`; utility scripts in `scripts/`.
Use two-space indentation, PascalCase component names, kebab-case utilities,
and `@/*` imports. Keep credentials and database access on the server.

## Domain conventions

Accounts can both buy and sell. `SELLER`/`BUYER` controls the default landing
page; `sellerVerified` gates produce posting. Authentication uses database
sessions and a signed JWT cookie, not NextAuth or Clerk.

Listings and buy requests support partial fulfillment: accepting an offer
reduces the available quantity instead of deleting the original post.
Conversations, offers, and transactions refer to either a listing or a buy
request. The responding buyer supplies the destination for a listing; the
responding seller supplies the origin for a buy request. Preserve both flows.
Completion requires seller handover/payment confirmation and buyer receipt.
Cancellation before shipping/payment restores the reserved quantity.

PhilSys QR/name/date comparison is a consistency check, not PSA signature
verification or proof of ID authenticity. Treat verification uploads and
profile information as sensitive. Check the current implementation before
claiming manual review, liveness, or face matching is complete.

Mapping uses Leaflet/react-leaflet and Cesium. Preserve browser-only loading,
Cesium asset copying, route start selection, and live vehicle tracking.
The interface uses Inter Tight, green/lime accents, and cream backgrounds.

## Recent local implementation changes

### Almanac and 3D assets

`app/almanac/page.tsx` and its CSS module add crop/animal category selection and
a chicken life-cycle view with an age slider, phases, milestones, and product
information. The chicken timeline runs through day 1460. The browser viewer
is `public/chicken3d.js`, using Three.js 0.160.0 from unpkg and these local assets:
`public/models/egg.glb`, `chick.glb`, and `chicken.glb`.
Keep viewer loading/disposal and responsive controls working when changing it.
The viewer and these three models are currently untracked local files.

### Google sign-in resilience

`app/api/auth/google/route.ts` catches unexpected preparation/completion failures
and returns JSON with HTTP 503. `components/GoogleSignIn.tsx` validates response
objects, required initialization fields, and link/register continuation data,
and displays readable failures for malformed or unsuccessful responses.
Preserve nonce checks, same-origin checks, rate limits, and account-linking checks.

### Database connections

The local `lib/database-url.ts` converts Supabase pooler URLs on port 5432 to
transaction-pooler port 6543 for runtime queries. `lib/prisma.ts` uses two pool
connections, 10-second idle/connect timeouts, and a global cached Prisma client
keyed by connection configuration. A changed key disconnects the old client.
The new helper is currently untracked; include it with any future Prisma change.
Migration configuration remains separate: `DIRECT_URL`, falling back to
`DATABASE_URL`, is resolved by `prisma7.config.ts`. Never print connection strings.

### Microsoft Dev Tunnels laptop hosting

The official Microsoft-signed CLI is installed locally at `.tools/devtunnel.exe`.
It must remain untracked. `scripts/devtunnel.mjs` resolves that executable on
Windows, falling back to `devtunnel` on PATH. Local package scripts are:

- `npm.cmd run tunnel:login`: sign in with Microsoft's device-code flow.
- `npm.cmd run tunnel`: forward port 3000 with authenticated tunnel access.
- `npm.cmd run tunnel:public`: allow anyone with the URL to reach the application.
- `npm.cmd run dev:tunnel`: start Next.js on `127.0.0.1:3000`.

Start the tunnel, then copy its HTTPS hostname containing `-3000`. In a second
PowerShell terminal, set `DEV_TUNNEL_HOST` to that exact hostname without scheme
or path, set `APP_URL` to its full HTTPS origin, and run `npm.cmd run dev:tunnel`.
`next.config.ts` permits that exact development origin; do not broadly allow
unrelated tunnel hosts. `APP_URL` controls generated email links. Google OAuth
also needs the exact HTTPS origin registered in its authorized JavaScript origins.
Temporary tunnel URLs change after restarting. Keep the laptop awake, connected,
and both processes running. Stop each with Ctrl+C. No database is deployed by this.

At this update, local HTTP access was verified, but Microsoft account sign-in
was still pending and no remote tunnel URL had been verified. Do not record
temporary sign-in codes, access tokens, or credentials in documentation.

## Validation and repository hygiene

Run lint and build for code changes, then smoke-test the affected pages and API
flows with the required local environment. There is no configured automated test
framework. On December 6, the production build passed, the homepage returned
HTTP 200, and targeted ESLint checks passed for the tunnel script and Next config.
Full lint reported 38 errors and 384 warnings across the existing workspace;
do not describe that check as passing. Remote-device/OAuth testing remains pending.

Keep `.env*`, tokens, identity documents, local uploads, CLI binaries, and temporary
outputs out of commits. The workspace also contains untracked Region XI GeoJSON
and QGIS files, `.claude/` skills, `knowledge.md`, `output/`, and `tmp/`; their
presence does not establish that they are required, integrated, or safe to publish.
Inspect and stage explicit paths rather than using `git add .`. Preserve unrelated
local edits. This file is self-contained so GitHub readers do not need the local
untracked `knowledge.md` import.
