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

| ID     | Requirement             | Status      | Notes                                        |
| ------ | ----------------------- | ----------- | -------------------------------------------- |
| FR-0.1 | Registration / login    | **Done**    | Email + password, JWT cookie                 |
| FR-0.2 | Logout, password change | **Done**    | `POST /api/auth/change-password`, sidebar UI |
| FR-1   | Task CRUD               | **Done**    | Areas, projects, tags, estimates             |
| FR-2   | Task statuses           | **Done**    | BACKLOG → DONE + CANCELLED                   |
| FR-3   | Subtasks                | **Done**    | Checklist per task                           |
| FR-4   | Recurring tasks         | **Done**    | RRULE + recurrence service                   |
| FR-5   | Quick add               | **Done**    | Inbox project                                |
| FR-6   | Drag and drop           | **Done**    | Kanban + calendar moves                      |
| FR-7   | List + filters          | **Done**    | Search, tags, overdue                        |
| FR-8   | Kanban                  | **Done**    | dnd-kit columns                              |
| FR-9   | Calendar                | **Done**    | Week / month grids                           |
| FR-10  | Today view              | **Done**    | Overdue + due today                          |
| FR-11  | View by area            | **Done**    | Sidebar selection                            |
| FR-12  | Deadlines               | **Done**    | `dueAt` on tasks                             |
| FR-13  | Reminders               | **Done**    | Offset per task, worker                      |
| FR-14  | Web Push                | **Done**    | VAPID + service worker                       |
| FR-15  | Overdue indication      | **Done**    | Styling + filter                             |
| FR-16  | Morning digest          | **Partial** | Optional in plan; not required for M6        |
| FR-17  | Task timer              | **Done**    | One active timer per user                    |
| FR-18  | Manual time entry       | **Done**    | `POST /api/tasks/[id]/time`                  |
| FR-19  | Estimate vs actual      | **Done**    | Task dialog time panel                       |
| FR-20  | Time report             | **Done**    | Tab «Время», Recharts + table                |
| FR-21  | Light / dark theme      | **Done**    | Toggle + `PATCH /api/user/theme`             |
| FR-22  | Export JSON/CSV         | **Done**    | `GET /api/export`                            |
| FR-23  | Job search as project   | **Done**    | No separate funnel entity                    |
| NFR-1  | Responsive layout       | **Partial** | Desktop-first; basic flex layouts            |
| NFR-2  | Fast UI                 | **Done**    | Client mutations + thin API                  |
| NFR-3  | Reliable persistence    | **Done**    | Prisma + PostgreSQL                          |
| NFR-4  | Russian UI              | **Done**    | Copy in components                           |
| NFR-5  | Docker deploy           | **Done**    | `docker-compose` in repo                     |
| NFR-6  | HTTPS for push          | **Done**    | Documented in README                         |

## Time tracking (M5)

- **Service:** `lib/services/timeEntryService.ts` — active timer, manual entries, per-task list, report aggregation by project.
- **API:** `GET|POST|DELETE /api/time/active`, `GET|POST /api/tasks/[id]/time`, `GET /api/time/report`.
- **UI:** `TaskTimerControl` on list rows, `TaskTimeSection` in task dialog, `TimeReportView` tab.

## Account polish (M6)

- **Export:** `lib/services/exportService.ts` — JSON bundle (areas, projects, tasks, goals) and flat tasks CSV.
- **Theme sync:** `User.theme` persisted via `PATCH /api/user/theme`; `ThemeToggle` updates server on change.
- **Password:** `lib/services/userService.ts` + sidebar dialog.

## Extension points

- External calendar sync: add a module under `lib/services/` and optional worker jobs (see NFR-7 in requirements).
- MCP tools: after stable service APIs, expose timer and task operations (see `docs/plan-mcp-server.md`).
