# Task Manager

Веб-приложение для учёта задач по нескольким направлениям жизни (работы, учёба, поиск работы).
Стек: Next.js (App Router, TypeScript) + Tailwind + shadcn/ui + Prisma + PostgreSQL.

Документация: `docs/requirements.md`, `docs/plan.md`, `docs/code-style.md`, `docs/plan-mcp-server.md` (план MCP для AI-агентов).

## Требования

- Node.js 20+
- [pnpm](https://pnpm.io) 10+ (`corepack enable` или см. `packageManager` в `package.json`)
- Локально установленная PostgreSQL (по умолчанию `localhost:5432`, пользователь `postgres`, пароль `postgres`)

Docker не нужен для разработки: он отложен на этап деплоя (см. ниже).

## Быстрый старт (разработка, без Docker)

```bash
# 1. Создать БД (один раз), например через psql:
#    psql -U postgres -c "CREATE DATABASE taskmanager"

# 2. Установить зависимости и подготовить .env
pnpm install
cp .env.example .env   # задайте SESSION_SECRET (openssl rand -base64 32)
#    DATABASE_URL по умолчанию: postgresql://postgres:postgres@localhost:5432/taskmanager

# 3. Применить миграции и заполнить демо-данными
pnpm db:migrate
pnpm db:seed        # demo@example.com / demo12345

# 4. Запустить приложение
pnpm dev            # http://localhost:3000
```

Worker (планировщик уведомлений) в режиме разработки: `pnpm worker`.

## Docker (отложено, для будущего деплоя)

`Dockerfile`, `docker-compose.yml`, `docker-compose.dev.yml` лежат в репозитории на будущее
(self-hosted деплой), но в разработке не используются и пока не верифицированы сборкой.

## Скрипты

| Скрипт                         | Назначение                                  |
| ------------------------------ | ------------------------------------------- |
| `pnpm dev`                     | dev-сервер Next.js                          |
| `pnpm build` / `pnpm start`    | production-сборка / запуск                  |
| `pnpm lint`                    | ESLint                                      |
| `pnpm format` / `format:check` | Prettier                                    |
| `pnpm typecheck`               | `tsc --noEmit` (app + worker)               |
| `pnpm test` / `test:watch`     | Vitest (юнит-тесты сервисов)                |
| `pnpm test:e2e`                | Playwright smoke (поднимает dev-сервер сам) |
| `pnpm worker`                  | worker-планировщик (tsx watch)              |
| `pnpm db:migrate`              | `prisma migrate dev`                        |
| `pnpm db:deploy`               | `prisma migrate deploy`                     |
| `pnpm db:seed`                 | демо-данные                                 |

## Тесты

- **Vitest** (`tests/unit/`): юнит-тесты сервисов. Prisma мокируется через `vi.mock("@/lib/db")`,
  поэтому база для юнит-тестов не нужна.
- **Playwright** (`tests/e2e/`): один smoke-тест (страница логина рендерится). Конфиг сам поднимает
  dev-сервер (`webServer` в `playwright.config.ts`); БД для него не нужна. В CI не запускается.

## Качество кода

- pre-commit (Husky + lint-staged): ESLint + Prettier на изменённые файлы, `tsc --noEmit`.
- commitlint: Conventional Commits (`feat:`, `fix:`, `chore:`, ...).
- Лимиты размеров из `docs/code-style.md` закреплены как ошибки ESLint.
- CI: `.github/workflows/ci.yml` — lint, typecheck, test, build.
