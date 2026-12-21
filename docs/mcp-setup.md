# MCP server setup

Task Manager exposes an MCP server (`packages/mcp-server`) that reuses `lib/services/*` with the same validation and DTO shapes as the web API.

## Prerequisites

### Direct mode (monorepo, default)

- PostgreSQL with `DATABASE_URL` (same as the Next.js app)
- `SESSION_SECRET` (same as the app)
- A session JWT or API key (`sk_…`) for the user

### HTTP API mode (remote app, no DB on agent host)

- `TASKMANAGER_API_BASE_URL` — app origin without trailing slash (e.g. `http://localhost:3000`)
- `TASKMANAGER_BEARER_TOKEN` — session JWT or API key for `Authorization: Bearer`

The MCP server calls existing `/api/*` routes with a bearer token (cookie not required).

## Get a bearer token (stdio)

1. Log in via `POST /api/auth/login` (or the login UI).
2. Copy the `session` httpOnly cookie value from the browser, **or** create an API key in the sidebar (**API-ключи**).
3. Set `TASKMANAGER_BEARER_TOKEN` to the JWT or `sk_…` key.

For local debugging only, you may set `TASKMANAGER_USER_ID` to a user id instead of a token (the server logs a warning).

## Run locally

**Direct (database):**

```bash
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/taskmanager"
export SESSION_SECRET="your-secret"
export TASKMANAGER_BEARER_TOKEN="eyJ..."
pnpm mcp
```

**HTTP API mode:**

```bash
export TASKMANAGER_API_BASE_URL="http://localhost:3000"
export TASKMANAGER_BEARER_TOKEN="sk_..."
pnpm mcp
```

Default transport is **stdio** (for Cursor / Claude Desktop).

## Cursor configuration

В этом репозитории уже есть **проектный** конфиг `.cursor/mcp.json`: Cursor сам поднимает stdio-процесс через `scripts/run_taskmanager_mcp.sh` (подхватывает корневой `.env`, при отсутствии токена — пользователя `demo@example.com`).

После изменения конфига: **Settings → MCP** → перезапуск сервера `taskmanager` (или Reload Window).

Ручной запуск того же процесса, что видит Cursor:

```bash
bash scripts/run_taskmanager_mcp.sh
```

Альтернатива — явный `env` в `mcp.json` (без скрипта):

```json
{
  "mcpServers": {
    "taskmanager": {
      "type": "stdio",
      "command": "npx",
      "args": ["tsx", "packages/mcp-server/src/main.ts"],
      "env": {
        "DATABASE_URL": "postgresql://postgres:postgres@localhost:5432/taskmanager",
        "SESSION_SECRET": "<from .env>",
        "TASKMANAGER_BEARER_TOKEN": "<jwt or sk_ key>"
      }
    }
  }
}
```

For HTTP API mode, set `TASKMANAGER_API_BASE_URL` and omit `DATABASE_URL` on machines without DB access.

## Environment

| Variable                    | Purpose                                                    |
| --------------------------- | ---------------------------------------------------------- |
| `TASKMANAGER_BEARER_TOKEN`  | JWT or `sk_` API key                                       |
| `TASKMANAGER_API_BASE_URL`  | Enables `HttpApiBackend` instead of direct Prisma/services |
| `TASKMANAGER_USER_ID`       | Dev-only auth bypass                                       |
| `TASKMANAGER_MCP_TRANSPORT` | `stdio` (default) or `http` (skeleton)                     |
| `TASKMANAGER_ALLOW_DELETE`  | Set to `false` to block delete tools                       |
| `MCP_HTTP_PORT`             | HTTP skeleton port (default `3100`)                        |

## Tools

Tools use the `taskmanager_` prefix (tasks, areas, projects, tags, subtasks, goals, **time**, **reminders**). See `docs/plan-mcp-server.md`.
