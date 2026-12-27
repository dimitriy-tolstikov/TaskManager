# HTTP API reference

All `/api` routes except **Auth** (login/register), **Health**, and **Logout** require a valid session cookie (`SESSION_COOKIE`, set by login/register).

| Method | Path                            | Auth    | Description                                                       |
| ------ | ------------------------------- | ------- | ----------------------------------------------------------------- |
| GET    | `/api/health`                   | Public  | Liveness; includes DB ping (`ok`, `db`).                          |
| POST   | `/api/auth/login`               | Public  | Email/password login; sets session cookie.                        |
| POST   | `/api/auth/register`            | Public  | Create account; sets session cookie.                              |
| POST   | `/api/auth/logout`              | Public  | Clears session cookie.                                            |
| POST   | `/api/auth/change-password`     | Session | Change password for the current user.                             |
| GET    | `/api/user/me`                  | Session | Current user profile (theme, digest settings).                    |
| PATCH  | `/api/user/theme`               | Session | Persist light/dark theme preference.                              |
| PATCH  | `/api/user/digest`              | Session | Morning digest on/off and hour.                                   |
| PATCH  | `/api/user/datetime`            | Session | Week start (Mon/Sun) and 12/24-hour time display.                 |
| GET    | `/api/areas`                    | Session | List areas (with projects).                                       |
| POST   | `/api/areas`                    | Session | Create area.                                                      |
| PATCH  | `/api/areas/[id]`               | Session | Update area.                                                      |
| DELETE | `/api/areas/[id]`               | Session | Delete area (cascades projects/tasks).                            |
| GET    | `/api/projects`                 | Session | List projects; optional `areaId` query.                           |
| POST   | `/api/projects`                 | Session | Create project.                                                   |
| PATCH  | `/api/projects/[id]`            | Session | Update project.                                                   |
| DELETE | `/api/projects/[id]`            | Session | Delete project.                                                   |
| GET    | `/api/tags`                     | Session | List tags.                                                        |
| POST   | `/api/tags`                     | Session | Create tag.                                                       |
| GET    | `/api/tasks`                    | Session | List tasks; filters via query (`q`, status, tags, dates, etc.).   |
| POST   | `/api/tasks`                    | Session | Create task.                                                      |
| PATCH  | `/api/tasks/[id]`               | Session | Update task fields/status.                                        |
| DELETE | `/api/tasks/[id]`               | Session | Delete task.                                                      |
| PATCH  | `/api/tasks/bulk`               | Session | Bulk update tasks (status, tags, project, etc.).                  |
| POST   | `/api/tasks/[id]/subtasks`      | Session | Add subtask to task.                                              |
| PATCH  | `/api/subtasks/[id]`            | Session | Update subtask (title, done).                                     |
| DELETE | `/api/subtasks/[id]`            | Session | Delete subtask.                                                   |
| GET    | `/api/tasks/[id]/reminders`     | Session | List reminders for a task.                                        |
| POST   | `/api/tasks/[id]/reminders`     | Session | Create reminder offset for a task.                                |
| DELETE | `/api/reminders/[id]`           | Session | Delete reminder.                                                  |
| GET    | `/api/tasks/[id]/time`          | Session | Time entries for a task.                                          |
| POST   | `/api/tasks/[id]/time`          | Session | Add manual time entry.                                            |
| GET    | `/api/time/active`              | Session | Active timer for current user, if any.                            |
| POST   | `/api/time/active`              | Session | Start timer on a task.                                            |
| DELETE | `/api/time/active`              | Session | Stop active timer.                                                |
| GET    | `/api/time/report`              | Session | Aggregated time report (`from`/`to` query).                       |
| GET    | `/api/goals`                    | Session | List goals with targets.                                          |
| POST   | `/api/goals`                    | Session | Create goal.                                                      |
| PATCH  | `/api/goals/[id]`               | Session | Update goal.                                                      |
| DELETE | `/api/goals/[id]`               | Session | Delete goal.                                                      |
| GET    | `/api/goals/dashboard`          | Session | Today’s goal windows (current, overdue, upcoming).                |
| POST   | `/api/goals/instances/[id]/ack` | Session | Acknowledge overdue goal instance.                                |
| GET    | `/api/dashboard/workload`       | Session | Workload summary for today view dashboard.                        |
| GET    | `/api/export`                   | Session | Export JSON bundle or CSV (`format` query).                       |
| POST   | `/api/import`                   | Session | Import export bundle (`mode=merge                                 | replace`). |
| POST   | `/api/templates/apply`          | Session | Apply task template (e.g. job search).                            |
| GET    | `/api/push/subscribe`           | Session | VAPID public key for Web Push.                                    |
| POST   | `/api/push/subscribe`           | Session | Register push subscription.                                       |
| GET    | `/api/notifications`            | Session | In-app notification history (`limit`, `cursor`, `unreadOnly`).    |
| GET    | `/api/notifications/unread-count` | Session | Unread in-app notification count.                               |
| PATCH  | `/api/notifications/read`       | Session | Mark notifications read (`ids[]` or `all: true`).                 |
| GET    | `/api/api-keys`                 | Session | List API keys (prefix only).                                      |
| POST   | `/api/api-keys`                 | Session | Create API key; raw key returned once.                            |
| DELETE | `/api/api-keys/[id]`            | Session | Revoke API key.                                                   |
| GET    | `/api/webhooks`                 | Session | List outbound webhook subscriptions.                              |
| POST   | `/api/webhooks`                 | Session | Create webhook (`url`, `events[]`, optional `secret`, `enabled`). |
| DELETE | `/api/webhooks/[id]`            | Session | Delete webhook subscription.                                      |

Outbound webhooks POST JSON `{ event, timestamp, data }` to subscribed URLs when tasks are created or updated. If a `secret` is set, the request includes `X-Webhook-Signature: sha256=<hmac>` over the raw body.

Validation uses Zod schemas in `lib/validation/**`. Errors return JSON `{ error: string }` with 4xx/5xx status codes via `lib/http.ts`.
