#!/usr/bin/env bash
# stdio MCP для Cursor (.cursor/mcp.json) и ручной отладки: pnpm mcp
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

TSX="$ROOT/node_modules/.bin/tsx"
if [[ ! -x "$TSX" ]]; then
  echo "run_taskmanager_mcp: run npm install / pnpm install first" >&2
  exit 1
fi

if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi

if [[ -z "${TASKMANAGER_BEARER_TOKEN:-}" && -z "${TASKMANAGER_USER_ID:-}" ]]; then
  TASKMANAGER_USER_ID="$(
    "$TSX" <<'TS'
import { db } from "./lib/db";
const user = await db.user.findFirst({
  where: { email: "demo@example.com" },
  select: { id: true },
});
await db.$disconnect();
if (!user) {
  console.error(
    "run_taskmanager_mcp: no demo@example.com — run db:seed or set TASKMANAGER_BEARER_TOKEN",
  );
  process.exit(1);
}
process.stdout.write(user.id);
TS
  )"
  export TASKMANAGER_USER_ID
fi

exec "$TSX" packages/mcp-server/src/main.ts