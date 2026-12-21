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

# 4. Запустить приложение и worker (два терминала)
pnpm dev            # http://localhost:3000
pnpm worker         # напоминания, утренний дайджест, push по целям
```

**Правило для локальной разработки:** поднимайте **и** `pnpm dev`, **и** `pnpm worker`.
Next.js отдаёт UI и API; worker раз в минуту отправляет Web Push (напоминания к дедлайнам, дайджест,
уведомления по целям). Без worker подписка на push в настройках сохранится, но уведомления не придут.

Те же переменные в `.env`, что для приложения: `DATABASE_URL`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
(см. `.env.example`).

## Docker (self-hosted)

Скопируйте переменные из `.env.example` в `.env` в корне репозитория. Обязательно задайте
`SESSION_SECRET`; для push-уведомлений — `VAPID_*` (см. комментарии в `.env.example`).

```bash
cp .env.example .env
# отредактируйте SESSION_SECRET и при необходимости VAPID_*

docker compose up --build -d
```

Сервисы:

- **`app`** — Next.js на порту 3000. Healthcheck: `GET /api/health` → `{ "ok": true, "db": "ok" }`
  (503, если БД недоступна; авторизация не требуется).
- **`worker`** — планировщик напоминаний; те же `DATABASE_URL` и переменные **VAPID**, что у web-приложения
  (нужны для Web Push).
- **`db`** — PostgreSQL 16, volume `pgdata`.

После первого запуска примените миграции (в контейнере app или с хоста при проброшенном порте 5432):

```bash
docker compose exec app node node_modules/prisma/build/index.js migrate deploy
# или локально: pnpm db:deploy с DATABASE_URL на db:5432
```

Проверка: `curl -s http://localhost:3000/api/health`

Для разработки по-прежнему удобнее пара процессов `pnpm dev` + `pnpm worker` без Docker; файл `docker-compose.dev.yml` —
отдельный вариант для dev-окружения в контейнерах.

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
