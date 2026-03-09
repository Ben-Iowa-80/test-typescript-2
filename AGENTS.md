# Agent Guide (typescript-starter)

This repo is a pnpm monorepo using Turborepo for task orchestration.
Use this document to quickly understand structure and responsibilities.

## Workspace layout

- `apps/`
  - `apps/server/` - Express.js server that hosts the tRPC API.
  - `apps/web/` - TanStack Start frontend web UI.
- `packages/`
  - `packages/api/` - Shared tRPC router used by `apps/server`.
  - `packages/shared/` - Shared utilities and functions used across apps/packages.

## Key relationships

- `apps/server` depends on `packages/api` for the tRPC router.
- `apps/web` and other apps/packages should depend on `packages/shared` for common utilities.

## Common commands

- `pnpm dev` - Runs `turbo dev` for all packages/apps.
- `pnpm build` - Runs `turbo build` for all packages/apps.
- `pnpm typecheck` - Runs `turbo typecheck` across the workspace.
- `pnpm test` - Runs `turbo test` across the workspace.
- `pnpm check` - Runs typecheck, lint, test, and build in sequence.
- `pnpm format` / `pnpm format:check` - Runs Prettier across the repo.

## Agent notes

- Prefer cross-package changes via `packages/shared` or `packages/api`.
- Keep API changes in `packages/api` and wire them in `apps/server`.
- Keep UI changes in `apps/web` and avoid server logic there.
- Prefer shared TS compiler settings from `packages/typescript-config` instead of duplicating compiler options.
- `packages/api` and `packages/shared` export built artifacts from `dist/`; keep library package exports explicit.
- Agents should follow the same extension/modification workflows documented in the repo `README.md` (for tRPC queries/mutations, HTTP route groups, DB services/queries, shared utilities, and new apps/packages) rather than introducing ad-hoc patterns.
- Agents must keep `README.md` up to date whenever they change project structure, setup steps, scripts/tooling, or recommended extension workflows.
- AI agents must never access, update, or use in context any portion of `.env` files.
- If environment variable changes are needed, or an agent needs to inspect env structure/fields, use the corresponding `.env.example` file and tell the user to apply the same changes to their local `.env`.
- A `scheema.sql` file should exist at the project root and contain the database structure; if it is missing and the user requests a DB call/query change, ask the user to provide `scheema.sql` before implementing DB changes.
- Update this `AGENTS.md` whenever new essential project information is introduced.

## Package-specific notes

### `apps/server`

- Hosts Express.js + tRPC; keep HTTP/server concerns here.
- Wire the router from `packages/api` and avoid duplicating API logic locally.
- Place server-only config (ports, middleware, adapters) in this app.
- Keep server HTTP route-group modules under `apps/server/src/http/` and use `apps/server/src/http/routes.ts` as the registration/composition entrypoint.
- Keycloak BFF auth is configured in `apps/server` via `.env` (`KEYCLOAK_*`, `SESSION_SECRET`, `WEB_ORIGIN`); keep tokens server-side in the session and expose auth state through server routes/tRPC context.
- Auth implementation is modularized under `apps/server/src/auth/` (`routes.ts`, `oidc.ts`, `session.ts`); keep `apps/server/src/index.ts` focused on app bootstrap, middleware, and tRPC wiring.
- Session auth supports server-side lazy refresh-token renewal (used by `/auth/me` and tRPC context); preserve refresh-token rotation behavior when changing token/session handling.
- ODBC DB access (if used) should stay server-only under `apps/server/src/db/`, with config sourced from `apps/server/.env` (`ODBC_*`) and shared query/result validation helpers kept centralized there.
- Keep reusable DB operation helpers in `apps/server/src/db/operations/` (for example, `queryRows` and `executeStatement`).
- Keep DB-backed data-source/service modules in `apps/server/src/db/services/` (for example, `users.ts`, `reports.ts`).
- Treat `apps/server/src/db/services/example.ts` as a starter example that demonstrates the expected service pattern.
- Keep shared DB operation types in `apps/server/src/db/types.ts` (for example, `QueryParam`, result metadata types).
- Normalize raw ODBC/DB errors in `apps/server/src/db/errors.ts` so services and API layers receive consistent DB error shapes.
- DB directory convention:
  - `operations/` = generic DB primitives/helpers (cross-domain).
  - `services/` = domain-specific DB functions/data sources (feature-oriented).
  - `types.ts` = shared DB helper types used by `operations` and `services`.
  - `errors.ts` = DB error normalization and classification helpers used by `operations`.

### `apps/web`

- TanStack Start web UI; keep routing, layouts, and UI concerns here.
- Import shared utilities from `packages/shared` instead of re-implementing.
- Consume tRPC via the client setup and keep API types from `packages/api`.

### `packages/api`

- Source of truth for tRPC routers, procedures, and input/output types.
- Organize API domains under `packages/api/src/modules/<domain>/` (for example, `router.ts`, `contract.ts`, `datasource.ts`, `index.ts`).
- Keep business logic and validation near each module router definition.
- Keep shared tRPC setup in `packages/api/src/trpc/core.ts` and app router composition in `packages/api/src/app/router.ts`.
- Treat legacy files in `packages/api/src/routers/`, `packages/api/src/router.ts`, `packages/api/src/trpc.ts`, and `packages/api/src/transactions.ts` as compatibility re-exports while migrating.
- Avoid app-specific runtime code; expose reusable API contracts.

### `packages/shared`

- Shared helpers, types, and utilities used across apps/packages.
- Keep the API surface small and stable; avoid app-specific assumptions.
- Favor pure functions and minimal dependencies.

### `packages/typescript-config`

- Shared TypeScript presets for `base`, `node-app`, `node-lib`, and `web`.
- Extend these presets from apps/packages to keep compiler behavior consistent as the monorepo grows.
