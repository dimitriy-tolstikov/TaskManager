# Architecture overview

Task Manager is a Next.js App Router application with a thin API layer, Prisma services, and a PostgreSQL database. A separate Node worker handles scheduled Web Push reminders.

## Layering

| Layer        | Location                      | Responsibility                    |
| ------------ | ----------------------------- | --------------------------------- |
| UI           | `components/`, `app/page.tsx` | Views, forms, client hooks        |
| API          | `app/api/**`                  | Auth, validation, HTTP mapping    |
| Services     | `lib/services/**`             | Business rules, Prisma access     |
| Validation   | `lib/validation/**`           | Shared Zod schemas                |
| Pure helpers | `lib/*.ts`                    | Formatting, date windows, reports |

## Requirement status matrix

Legend: **Done** — implemented in MVP; **Partial** — subset or optional item; **Out** — explicitly out of scope.

| ID     | Requirement             | Status      | Notes                                                               |
| ------ | ----------------------- | ----------- | ------------------------------------------------------------------- |
| FR-0.1 | Registration / login    | **Done**    | Email + password, JWT cookie                                        |
| FR-0.2 | Logout, password change | **Done**    | `POST /api/auth/change-password`, sidebar UI                        |
| FR-1   | Task CRUD               | **Done**    | Areas, projects, tags, estimates                                    |
| FR-2   | Task statuses           | **Done**    | BACKLOG → DONE + CANCELLED                                          |
| FR-3   | Subtasks                | **Done**    | Checklist per task                                                  |
| FR-4   | Recurring tasks         | **Done**    | RRULE + recurrence service                                          |
| FR-5   | Quick add               | **Done**    | Inbox project                                                       |
| FR-6   | Drag and drop           | **Done**    | Kanban + calendar moves                                             |
| FR-7   | List + filters          | **Done**    | Search, tags, overdue                                               |
| FR-8   | Kanban                  | **Done**    | dnd-kit columns                                                     |
| FR-9   | Calendar                | **Done**    | Week / month grids                                                  |
| FR-10  | Today view              | **Done**    | Overdue + due today                                                 |
| FR-11  | View by area            | **Done**    | Sidebar selection                                                   |
| FR-12  | Deadlines               | **Done**    | `dueAt` on tasks                                                    |
| FR-13  | Reminders               | **Done**    | Offset per task, worker                                             |
| FR-14  | Web Push                | **Done**    | VAPID + service worker                                              |
| FR-15  | Overdue indication      | **Done**    | Styling + filter                                                    |
| FR-16  | Morning digest          | **Done**    | `PATCH /api/user/digest`, worker `digestService`                    |
| FR-17  | Task timer              | **Done**    | One active timer per user                                           |
| FR-18  | Manual time entry       | **Done**    | `POST /api/tasks/[id]/time`                                         |
| FR-19  | Estimate vs actual      | **Done**    | Task dialog time panel                                              |
| FR-20  | Time report             | **Done**    | Tab «Время», Recharts + table                                       |
| FR-21  | Light / dark theme      | **Done**    | Toggle + `PATCH /api/user/theme`                                    |
| FR-22  | Export JSON/CSV         | **Done**    | `GET /api/export`, `POST /api/import` (sidebar)                     |
| FR-24  | Bulk task actions       | **Done**    | `PATCH /api/tasks/bulk`, list selection toolbar                     |
| FR-25  | Task templates          | **Done**    | `POST /api/templates/apply` (job search)                            |
| FR-26  | Workload dashboard      | **Done**    | `GET /api/dashboard/workload`, Today tab                            |
| FR-23  | Job search as project   | **Done**    | No separate funnel entity                                           |
| NFR-1  | Responsive layout       | **Partial** | Mobile sidebar drawer (`sm+` fixed nav); touch targets on task rows |
| NFR-2  | Fast UI                 | **Done**    | Client mutations + thin API                                         |
| NFR-3  | Reliable persistence    | **Done**    | Prisma + PostgreSQL                                                 |
| NFR-4  | Russian UI              | **Partial** | `lib/i18n` + `t()` on login/views/sidebar scaffold                  |
| NFR-5  | Docker deploy           | **Done**    | `docker-compose` in repo                                            |
| NFR-6  | HTTPS for push          | **Done**    | Documented in README                                                |

## Time tracking (M5)

- **Service:** `lib/services/timeEntryService.ts` — active timer, manual entries, per-task list, report aggregation by project.
- **API:** `GET|POST|DELETE /api/time/active`, `GET|POST /api/tasks/[id]/time`, `GET /api/time/report`.
- **UI:** `TaskTimerControl` on list rows, `TaskTimeSection` in task dialog, `TimeReportView` tab.

## Account polish (M6)

- **Export:** `lib/services/exportService.ts` — JSON bundle (areas, projects, tasks, goals) and flat tasks CSV.
- **Import:** `lib/services/importService.ts` — merge/replace from the same bundle schema (`ExportMenu`).
- **Theme sync:** `User.theme` persisted via `PATCH /api/user/theme`; `ThemeToggle` updates server on change.
- **Password:** `lib/services/userService.ts` + sidebar dialog.
- **Digest:** `DigestSettingsForm` + `lib/services/digestService.ts` (worker sends morning push).

## P4 quality

- **API catalog:** `docs/api.md` — route table for all handlers under `app/api/`.
- **E2E in CI:** `.github/workflows/ci.yml` job `e2e` — Postgres service, migrate deploy, seed, Playwright.
- **i18n:** `lib/i18n/ru.ts` and `t()`; high-traffic labels migrated incrementally.
- **Mobile nav:** Hamburger in `TasksAppBody`; overlay `AppSidebar` below `sm` breakpoint.

## Extension points

- **Outbound webhooks (NFR-7):** `WebhookSubscription` in Prisma; `lib/services/webhookService.ts` dispatches `task.created` / `task.updated` from `taskService` (fire-and-forget POST with optional HMAC). Manage subscriptions in the sidebar or via `GET/POST /api/webhooks`, `DELETE /api/webhooks/[id]`.
- External calendar sync: add a module under `lib/services/` and optional worker jobs (see NFR-7 in requirements).
- MCP tools: after stable service APIs, expose timer and task operations (see `docs/plan-mcp-server.md`).
