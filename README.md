# typescript-starter

Template monorepo for TypeScript projects using:

- `pnpm` workspaces
- `Turborepo`
- `apps/server` (Express + tRPC)
- `apps/web` (TanStack Start)
- `packages/api` (shared tRPC contracts/routers)
- `packages/shared` (shared utilities)

## Quick Start

1. Install dependencies

```bash
pnpm install
```

2. Start all apps/packages in dev mode

```bash
pnpm dev
```

If `apps/web` fails to start because TanStack devtools event-bus port `42069` is already in use, disable the Vite devtools plugin for that session:

```powershell
$env:TANSTACK_DEVTOOLS_VITE='0'; pnpm dev
```

3. Validate the workspace

```bash
pnpm check
```

## Common Commands

- `pnpm dev` - Run workspace dev tasks via Turbo
- `pnpm build` - Build all apps/packages
- `pnpm typecheck` - Typecheck all apps/packages
- `pnpm lint` - Lint all apps/packages
- `pnpm test` - Run tests across the workspace
- `pnpm format` - Format repo with Prettier
- `pnpm format:check` - Check formatting

## Project Structure

- `apps/server`
  - Express app bootstrap and middleware setup
  - HTTP route registration (`src/http/routes.ts`)
  - tRPC context creation (`src/trpc/context.ts`)
  - Auth and DB integrations (`src/auth`, `src/db`)
- `apps/web`
  - TanStack Start UI routes/components
  - tRPC React Query client setup (`src/lib/trpcQuerySetup.tsx`)
- `packages/api`
  - Shared tRPC router definitions and API contracts
  - Feature modules under `src/modules/<domain>/` (`router.ts`, contracts/types)
- `packages/shared`
  - Shared pure utilities/types
- `packages/typescript-config`
  - Shared TS config presets
- `packages/eslint-config`
  - Shared ESLint flat config

## Adding a New tRPC Query or Mutation

This template uses namespaced routers, so new API features should be added inside `packages/api/src/modules/`.
Legacy files under `packages/api/src/routers/`, `packages/api/src/router.ts`, `packages/api/src/trpc.ts`, and `packages/api/src/transactions.ts` are compatibility re-exports during migration.

### 1. Choose or create a router namespace

Examples:

- `packages/api/src/modules/users/router.ts`
- `packages/api/src/modules/reports/router.ts`

Use an existing namespace if the functionality belongs there. Create a new module directory when it is a new domain.

### 2. Add procedures to the router

Use helpers from `packages/api/src/trpc/core.ts`:

- `publicProcedure` for unauthenticated procedures
- `protectedProcedure` for authenticated procedures
- `createRouter` to create a router module

Example shape:

```ts
import { z } from "zod";
import { createRouter, protectedProcedure } from "../../trpc/core.js";

export const usersRouter = createRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    return { users: [] };
  }),
  byId: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      return { user: { id: input.id } };
    }),
});
```

### 3. Export the router from the module barrel

Update `packages/api/src/modules/users/index.ts`:

```ts
export { usersRouter } from "./router.js";
```

### 4. Register the namespace in the root API router

Update `packages/api/src/app/router.ts`:

```ts
export const appRouter = createRouter({
  system: systemRouter,
  auth: authRouter,
  transactions: transactionsRouter,
  users: usersRouter,
});
```

### 5. Use it from the web app

Client calls will be namespaced:

- `trpc.users.list.useQuery()`
- `trpc.users.byId.useQuery({ id })`
- `trpcClient.users.list.query()`

### 6. If the procedure needs server services

Add the service type to the relevant module (for example, `packages/api/src/modules/<domain>/datasource.ts`) and include it in `packages/api/src/trpc/core.ts` context. Then provide the implementation from `apps/server/src/trpc/context.ts`.

This keeps `packages/api` app-agnostic while still defining the contract.

## Adding a New Server HTTP Route Group

Use HTTP routes for concerns that are not tRPC procedures (auth redirects/callbacks, health checks, webhooks, file uploads, etc.).

### 1. Create a route module

Create a file such as:

- `apps/server/src/http/health.ts`
- `apps/server/src/http/webhooks.ts`

Pattern:

```ts
import type { Express } from "express";

export const registerHealthRoutes = (app: Express) => {
  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
};
```

### 2. Register it in `apps/server/src/http/routes.ts`

`registerHttpRoutes(...)` is the central composition point for Express route groups.

Add the new route registration there instead of growing `apps/server/src/index.ts`.

## Adding a New DB Query / Data Source

Keep DB-specific code inside `apps/server/src/db/`.

### Database schema file requirement

- A `scheema.sql` file should exist at the project root and contain the database structure.
- If `scheema.sql` is missing and a database call/query is requested, ask the user to provide `scheema.sql` before implementing the DB change.

### Directory conventions

- `apps/server/src/db/operations/`: generic, reusable DB actions that are not tied to a domain model.
- `apps/server/src/db/services/`: domain-specific data access functions/services (for example, transactions, users, reports).
- `apps/server/src/db/types.ts`: shared DB helper types used by operations/services.
- `apps/server/src/db/errors.ts`: DB error normalization utilities (`DbOperationError`, `normalizeDbError`) used by operations.

Use `operations` when code can be reused across domains, and `services` when code represents a specific business/data area.

### Recommended pattern

1. Add/extend a service module in `apps/server/src/db/services/`
   - Example: `users.ts`, `reports.ts`
   - Starter example in this repo: `example.ts`
2. Define or reuse Zod schemas in `packages/api` (shared contract)
3. Use `queryRows(...)` from `apps/server/src/db/operations/query.ts` for read queries with row validation
4. Use `executeStatement(...)` from `apps/server/src/db/operations/execute.ts` for inserts/updates/deletes
5. Let operation helpers normalize raw ODBC errors through `apps/server/src/db/errors.ts`
6. Keep shared DB operation types in `apps/server/src/db/types.ts` (`QueryParam`, result metadata)
7. Inject the service into tRPC context in `apps/server/src/trpc/context.ts`
8. Consume the service inside a tRPC router procedure in `packages/api/src/modules/<domain>/router.ts`

This keeps:

- SQL in the server app
- contracts in `packages/api`
- UI consuming only typed API outputs

## Adding Shared Utilities

Use `packages/shared` for:

- formatting helpers
- pure data transforms
- shared constants (non-app-specific)
- cross-app utility functions

Avoid putting server-only logic or browser-only runtime assumptions in `packages/shared`.

## Adding a New App or Package (Recommended Baseline)

Each new workspace should include:

- `package.json` with scripts:
  - `dev`
  - `build`
  - `typecheck`
  - `lint`
  - `test`
  - `clean`
- `tsconfig.json` extending `packages/typescript-config`
- `src/` entrypoint(s)

Library packages should build to `dist/` and export built artifacts via `exports`.

## Environment Variables

AI agent workflow rule:

- Do not read or use `.env` file contents in agent context.
- Use `.env.example` files to inspect env structure and expected variables.
- If changes are needed, update `.env.example` and instruct the user to apply the same changes to their local `.env`.

## Notes for Scaling

- Prefer new features as namespaced tRPC modules under `packages/api/src/modules/<domain>/` instead of adding many procedures to one file.
- Keep `apps/server/src/index.ts` focused on bootstrap/middleware only.
- Add more composition entrypoints (for jobs, webhooks, integrations) as the template grows.
- Keep shared config/tooling centralized (`packages/typescript-config`, `packages/eslint-config`).
