# MCP server setup

Task Manager exposes an MCP server (`packages/mcp-server`) that reuses `lib/services/*` with the same validation and DTO shapes as the web API.

## Prerequisites

- PostgreSQL with `DATABASE_URL` (same as the Next.js app)
- `SESSION_SECRET` (same as the app)
- A session JWT for the user (see below)

## Get a bearer token (stdio)

1. Log in via `POST /api/auth/login` (or the login UI).
2. Copy the `session` httpOnly cookie value from the browser, **or** read it from the login response if you add a dev helper.
3. Set `TASKMANAGER_BEARER_TOKEN` to that JWT string.

For local debugging only, you may set `TASKMANAGER_USER_ID` to a user id instead of a token (the server logs a warning).

## Run locally

```bash
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/taskmanager"
export SESSION_SECRET="your-secret"
export TASKMANAGER_BEARER_TOKEN="eyJ..."
pnpm mcp
```

Default transport is **stdio** (for Cursor / Claude Desktop).

## Cursor configuration

```json
{
  "mcpServers": {
    "taskmanager": {
      "command": "npx",
      "args": ["tsx", "packages/mcp-server/src/main.ts"],
      "env": {
        "DATABASE_URL": "postgresql://postgres:postgres@localhost:5432/taskmanager",
        "SESSION_SECRET": "<from .env>",
        "TASKMANAGER_BEARER_TOKEN": "<jwt>"
      }
    }
  }
}
```

## Environment

| Variable                    | Purpose                                |
| --------------------------- | -------------------------------------- |
| `TASKMANAGER_BEARER_TOKEN`  | JWT (`verifySessionToken`)             |
| `TASKMANAGER_USER_ID`       | Dev-only auth bypass                   |
| `TASKMANAGER_MCP_TRANSPORT` | `stdio` (default) or `http` (skeleton) |
| `TASKMANAGER_ALLOW_DELETE`  | Set to `false` to block delete tools   |
| `MCP_HTTP_PORT`             | HTTP skeleton port (default `3100`)    |

## Tools

All tools use the `taskmanager_` prefix (tasks, areas, projects, tags, subtasks, goals). See `docs/plan-mcp-server.md` for the full catalog.
