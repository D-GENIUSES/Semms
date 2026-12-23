# Shared packages

| Workspace | Responsibility | Public entry points |
| --- | --- | --- |
| `@semms/api` | Supabase client, contracts, queries, and hooks. | `@semms/api`, `@semms/api/react` |
| `@semms/core` | Domain types, validation, and utilities. | `@semms/core` |
| `@semms/tokens` | Shared visual tokens and styles. | `@semms/tokens`, `@semms/tokens/theme.css`, `@semms/tokens/tokens.json`, `@semms/tokens/tailwind-preset` |

Each package declares its exports in `package.json`. Use those entry points and avoid dependencies on `apps/web`. These private workspaces are consumed as source within the monorepo.

Run `pnpm lint` and `pnpm typecheck` from the root to check all workspaces. Read the [architecture boundaries](../docs/architecture.md) before introducing shared dependencies.
