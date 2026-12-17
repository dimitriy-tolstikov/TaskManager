# План MCP-сервера для Task Manager

Статус: v1.1 — MCP v0 в `packages/mcp-server`; P3: HTTP backend, time/reminder tools, API keys

Основание: `docs/requirements.md`, `docs/plan.md`, `docs/code-style.md`, обзор кодовой базы (декабрь 2026).

---

## Часть A. Обзор проекта и что улучшить

### A.1. Текущее состояние

Task Manager — monorepo Next.js 16 (App Router): UI на React 19, API в route handlers, бизнес-логика в `lib/services/*`, PostgreSQL через Prisma 6. Аутентификация: cookie JWT и `Authorization: Bearer` (JWT или `sk_` API keys). Процессы `worker/` и `packages/mcp-server` (stdio / задел HTTP).

| Область                                               | Статус                            |
| ----------------------------------------------------- | --------------------------------- |
| Areas, Projects, Tasks, Subtasks, Tags                | Готово                            |
| Kanban, Today, Calendar, повторяющиеся задачи (rrule) | Готово                            |
| Цели (Goals), dashboard, ack просроченных             | Готово (`docs/plan-goals.md`)     |
| Напоминания, Web Push, service worker                 | Готово                            |
| Time tracking, отчёты                                 | Готово (`timeEntryService`)       |
| Экспорт JSON/CSV, iCal (`GET /api/export/ics`)        | Готово                            |
| MCP-сервер (tools, direct + HTTP backend)             | Готово (`docs/mcp-setup.md`)      |
| API keys для агентов                                  | Готово (`ApiKey`, sidebar)        |
| Смена пароля                                          | Готово                            |
| Тема `User.theme`                                     | Синхронизация с БД + localStorage |

Паттерн качества: Zod в `lib/validation/`, доменные ошибки в `lib/errors.ts`, Vitest на сервисы, Playwright e2e локально, CI (lint, typecheck, test, build).

### A.2. Приоритетные улучшения

**P0 — корректность и безопасность**

1. **Edge-защита роутов:** в репозитории есть `proxy.ts` с редиректами и sliding session, но нет подключённого middleware Next — login/register не редиректят залогиненных, sliding cookie на каждый запрос не работает.
2. **M4 (уведомления):** `web-push`, `public/sw.js`, API подписки, CRUD напоминаний в задачах, реальная отправка в worker.
3. **Docker:** верифицировать `docker compose build && up`, образ worker, переменные VAPID.

**P1 — требования MVP+**

4. **M5:** TimeEntry API + UI таймера; Recharts в зависимостях.
5. **FR-0.2:** смена пароля.
6. **M6:** экспорт JSON/CSV; опционально синхронизация темы с БД.
7. **e2e в CI** с ephemeral Postgres (сейчас богатый набор e2e только локально).

**P2 — сопровождение**

8. **`docs/ARCHITECTURE.md`** и матрица «требование → статус»; краткий контракт API (OpenAPI или таблица).
9. **Worker:** общий `lib/db` и вызовы через сервисы, а не прямой Prisma (как планируется для MCP).
10. **Health:** `GET /api/health`, структурированные логи worker.
11. **i18n:** словарь строк вместо хардкода (на будущее).

### A.3. Зачем MCP-сервер

MCP даёт AI-агентам (Cursor, Claude Desktop и др.) типизированный доступ к задачам без парсинга HTML: «покажи просроченное», «создай задачу в inbox», «обнови статус», «что по целям на сегодня». Сервер должен **переиспользовать** `lib/services/*`, а не дублировать REST или Prisma.

---

## Часть B. Спецификация MCP-сервера

### B.1. Цели и non-goals

**Цели**

1. Безопасный программный доступ агентов к данным пользователя: задачи, проекты, теги, подзадачи, цели.
2. Единая бизнес-логика с веб-приложением: `lib/services/*` + `lib/validation/*`.
3. Клиенты: stdio (локально), Streamable HTTP (Docker / удалённый агент).
4. Tenancy: каждый вызов с `userId` из токена, без параметра «чужой userId» в tools.
5. JSON-ответы, совместимые с DTO из `lib/apiClient.ts`.

**Non-goals (первые итерации)**

| Не делаем                                         | Причина                                 |
| ------------------------------------------------- | --------------------------------------- |
| OAuth / SSO                                       | Вне scope `requirements.md`             |
| Совместная работа                                 | MVP single-user                         |
| Web Push и UI                                     | Не задача MCP                           |
| Fine-grained PAT scopes                           | Сейчас полный доступ владельца ключа    |
| Замена всех route handlers 1:1                    | MCP — фасад, не второй REST             |
| npm-пакет с вшитым Prisma без исходников монорепо | Позже: remote-only режим через HTTP API |

### B.2. Аутентификация

| Вариант                                                      | Рекомендация                                                |
| ------------------------------------------------------------ | ----------------------------------------------------------- |
| **Bearer JWT** (тот же HS256 / `SESSION_SECRET`, что cookie) | **Основной**, через `verifySessionToken` без `next/headers` |
| API keys (`sk_…`, модель `ApiKey`)                           | Реализовано; scopes — позже                                 |
| OAuth                                                        | Не планируется                                              |

**Практика**

- **MCP-M0–M1:** токен после `POST /api/auth/login` (значение cookie `session`) → env `TASKMANAGER_BEARER_TOKEN` для stdio.
- **MCP-M2 (приложение):** endpoint или страница «Токен для агентов»: email+password → JWT с `aud: "mcp"`, TTL 90 дней.
- **HTTP transport:** заголовок `Authorization: Bearer <jwt>` на каждый запрос MCP.

**Рефакторинг (чтобы MCP не импортировал Next):**

```
lib/sessionToken.ts     # createSessionToken, verifySessionToken (вынести из lib/auth.ts)
lib/auth.ts             # cookie + getSession() → импорт sessionToken
packages/mcp-server/    # только sessionToken + services
```

Для локальной отладки (только dev): `TASKMANAGER_USER_ID` с явным warning в логах.

### B.3. Транспорт и развёртывание

| Транспорт           | Сценарий                               | Фаза                |
| ------------------- | -------------------------------------- | ------------------- |
| **stdio**           | Cursor / Claude Desktop на машине с БД | MCP-M0 (default)    |
| **Streamable HTTP** | docker-compose, удалённый агент        | MCP-M3, порт `3100` |
| Legacy SSE          | Старые клиенты                         | Не приоритет        |

| Режим                          | Описание                                                   |
| ------------------------------ | ---------------------------------------------------------- |
| **A. In-process (монорепо)**   | Как `worker/`: `DATABASE_URL`, импорт `@/lib/services/*`   |
| **B. stdio из репо**           | `tsx packages/mcp-server/src/main.ts` в `.cursor/mcp.json` |
| **C. HTTP sidecar**            | Сервис `mcp` в `docker-compose.yml`                        |
| **D. Standalone npm (remote)** | `HttpApiBackend` + `TASKMANAGER_API_BASE_URL`              |

Рекомендация для self-hosted: **A + B**; для агента без доступа к БД — **C** или **D**.

Пример конфигурации Cursor (черновик):

```json
{
  "mcpServers": {
    "taskmanager": {
      "command": "npx",
      "args": ["tsx", "packages/mcp-server/src/main.ts"],
      "env": {
        "DATABASE_URL": "postgresql://postgres:postgres@localhost:5432/taskmanager",
        "SESSION_SECRET": "<из .env>",
        "TASKMANAGER_BEARER_TOKEN": "<jwt после логина>"
      }
    }
  }
}
```

### B.4. Каталог tools

Соглашения: префикс `taskmanager_`; входы — существующие zod-схемы из `lib/validation/*`; ответ — JSON в text content MCP; даты ISO 8601.

Сериализация в `lib/mcp/serialize.ts` (поля как `TaskDto` в `lib/apiClient.ts`, include из `lib/services/taskInclude.ts`).

| Tool                                                                     | Назначение                        | Сервис                                         |
| ------------------------------------------------------------------------ | --------------------------------- | ---------------------------------------------- |
| `taskmanager_list_areas`                                                 | Направления                       | `listAreas`                                    |
| `taskmanager_create_area` / `update_area` / `delete_area`                | CRUD area                         | `areaService`                                  |
| `taskmanager_list_projects`                                              | Проекты (`areaId?`)               | `listProjects`                                 |
| `taskmanager_create_project` / `update_project` / `delete_project`       | CRUD project                      | `projectService`                               |
| `taskmanager_list_tasks`                                                 | Фильтры как в API                 | `listTasks` + `taskFiltersSchema`              |
| `taskmanager_get_task`                                                   | Одна задача                       | `getTask` (добавить в `taskService`, если нет) |
| `taskmanager_create_task`                                                | Quick add / полная форма          | `createTask`                                   |
| `taskmanager_update_task`                                                | Статус, дедлайн, теги, recurrence | `updateTask`                                   |
| `taskmanager_delete_task`                                                | Удаление                          | `deleteTask`                                   |
| `taskmanager_search_tasks`                                               | Sugar: `q` + фильтры              | `listTasks`                                    |
| `taskmanager_complete_task`                                              | Sugar: status DONE                | `updateTask`                                   |
| `taskmanager_list_tags` / `taskmanager_create_tag`                       | Теги                              | `tagService`                                   |
| `taskmanager_add_subtask` / `update_subtask` / `delete_subtask`          | Чеклист                           | `subtaskService`                               |
| `taskmanager_list_goals` / `create_goal` / `update_goal` / `delete_goal` | Цели                              | `goalService`                                  |
| `taskmanager_goals_dashboard`                                            | Сегодня / overdue                 | `getDashboard`                                 |
| `taskmanager_ack_goal_instance`                                          | Закрыть просроченное окно         | `acknowledgeInstance`                          |
| `taskmanager_get_active_timer` / `start_timer` / `stop_timer`            | Таймер                            | `timeEntryService`                             |
| `taskmanager_add_time_entry` / `get_task_time`                           | Ручное время / сводка             | `timeEntryService`                             |
| `taskmanager_list_reminders` / `add_reminder` / `delete_reminder`        | Напоминания задачи                | `reminderService`                              |

**Ошибки:** маппинг `ValidationError`, `NotFoundError`, `UnauthorizedError` из `lib/errors.ts` в `isError` content MCP (тексты как в API, на русском).

### B.5. Resources (опционально, MCP-M2–M3)

Только чтение; мутации через tools.

| URI                                            | Содержимое       |
| ---------------------------------------------- | ---------------- |
| `taskmanager://hierarchy`                      | Areas + projects |
| `taskmanager://tasks?status=TODO&overdue=true` | Список задач     |
| `taskmanager://task/{taskId}`                  | Одна задача      |
| `taskmanager://goals/dashboard`                | Dashboard целей  |
| `taskmanager://tags`                           | Теги             |

**Prompts (низкий приоритет):** `taskmanager_plan_today` — шаблон с данными dashboard + просроченные задачи.

### B.6. Безопасность

- После `verifySessionToken` все вызовы только с этим `userId`; ownership уже в сервисах (`getOwnedTask` и т.д.).
- **MCP-M0–M3:** полный доступ к своим данным (как вошедший пользователь).
- **MCP-M4:** scopes на PAT: `tasks:read`, `tasks:write`, `*`.
- **Rate limit (in-memory):** 120 tool calls / мин / user; burst create 30 / мин; `list_tasks` без жёстких фильтров — cap 200 записей.
- Не логировать Bearer и пароли; HTTP по умолчанию `127.0.0.1`; destructive tools с пометкой в описании; опционально `TASKMANAGER_ALLOW_DELETE=false`.

### B.7. Структура репозитория

```
packages/mcp-server/
  package.json              # @modelcontextprotocol/sdk, bin taskmanager-mcp
  tsconfig.json             # paths "@/*" -> ../..
  Dockerfile
  src/
    main.ts                   # transport по env
    createServer.ts           # регистрация tools/resources
    auth/resolveSession.ts
    context/requestContext.ts # userId + rateLimiter
    tools/
      registerTasks.ts
      registerAreas.ts
      registerProjects.ts
      registerTags.ts
      registerSubtasks.ts
      registerGoals.ts
      registerTime.ts
      registerReminders.ts
    resources/registerResources.ts
    transports/stdio.ts
    transports/http.ts
    errors/mapDomainError.ts
    backend/
      types.ts                # интерфейс TaskManagerBackend
      direct.ts               # импорт lib/services
      http.ts                 # fetch /api/* + Bearer
  tests/
    auth.test.ts
    tools.tasks.test.ts

lib/
  sessionToken.ts             # выделить из lib/auth.ts
  mcp/serialize.ts

docker-compose.yml            # сервис mcp (по аналогии worker)
package.json                  # скрипт "mcp": "tsx packages/mcp-server/src/main.ts"
```

### B.8. Интеграция без дублирования сервисов

```
MCP tool handler
  → resolveSession() → userId
  → zod.parse(input, existingSchema)
  → serviceMethod(userId, input)
  → serialize(result)
```

Два backend-адаптера с одним `register*(backend)`:

- **DirectServiceBackend** — импорт `lib/services` + `lib/db.ts` (режим A/B).
- **HttpApiBackend** — как `lib/apiClient.ts`, но `Authorization: Bearer` (режим D).

Route handlers остаются тонкими; MCP не вызывает Prisma напрямую (в отличие от текущего worker — для MCP сразу через сервисы).

### B.9. Тестирование

| Уровень     | Что                                                                       |
| ----------- | ------------------------------------------------------------------------- |
| Unit        | serialize, mapDomainError, zod-входы tools; handlers с `vi.mock` сервисов |
| Integration | test DB + реальные сервисы, вызов handler без subprocess                  |
| MCP smoke   | `@modelcontextprotocol/sdk` Client → stdio subprocess (1 тест в CI)       |
| E2E веба    | Существующий Playwright — без дублирования                                |

Обязательные сценарии: без токена → unauthorized; `create_task` только `title` → inbox; recurring DONE → `recurrenceService`; чужой `taskId` → NotFound.

CI: добавить `tsc -p packages/mcp-server` в `typecheck`.

### B.10. Итерации MCP (MCP-M0 … MCP-M5)

| Фаза       | Содержание                                                                            | Критерий готовности                                      |
| ---------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **MCP-M0** | stdio, Bearer из env, tools: `list_tasks`, `create_task`, `update_task`, `list_areas` | В Cursor агент создаёт задачу в inbox                    |
| **MCP-M1** | Полный CRUD tasks/areas/projects/tags/subtasks; `sessionToken.ts`; serialize          | Паритет с `apiClient` для MVP-сущностей                  |
| **MCP-M2** | Goals + dashboard; resources hierarchy/tasks                                          | Агент собирает «план на день»                            |
| **MCP-M3** | HTTP transport, rate limit, compose `mcp`, `TASKMANAGER_ALLOW_DELETE`                 | Удалённый клиент по Bearer                               |
| **MCP-M4** | Agent API keys в Prisma + UI, scopes                                                  | Без долгоживущего JWT в конфиге                          |
| **MCP-M5** | Tools таймера/напоминаний                                                             | После `timeEntryService` / reminder service в приложении |

Ветки: `feat/mcp-m0-scaffold`, `feat/mcp-m1-crud`, … conventional commits.

### B.11. Сводка решений

| Вопрос           | Решение                                                       |
| ---------------- | ------------------------------------------------------------- |
| Auth             | Bearer JWT (`verifySessionToken`), позже PAT                  |
| Transport        | stdio (MCP-M0), Streamable HTTP (MCP-M3)                      |
| Deploy           | In-process в монорепо; docker sidecar; npm remote опционально |
| Логика           | `lib/services` + `lib/validation`                             |
| Контракты агенту | `lib/mcp/serialize.ts` ≈ `lib/apiClient.ts`                   |
| Time / Reminders | Отложить до сервисного слоя приложения                        |

---

## Связанные документы

- `docs/plan.md` — milestones M0–M6 приложения
- `docs/plan-goals.md` — цели (уже в продакшен-коде)
- `docs/code-style.md` — слои и лимиты ESLint

Следующий шаг реализации: **MCP-M0** (scaffold `packages/mcp-server`, four tools, пример `.cursor/mcp.json` в README или `docs/mcp-setup.md`).
