# Airport Ground Operations & Turnaround Management

## Scope

This milestone adds tenant-scoped turnaround records linked to existing tenant flight operations, typed ground-service tasks, team/member assignment metadata, validated task and turnaround lifecycles, operational readiness summaries, and append-only audit events.

## API

All routes are mounted at `/api/v1/ground-operations` and require an authenticated bearer session plus an active organization selected through `X-Organization-Id`.

- `POST /` — create a turnaround for a non-cancelled tenant flight operation.
- `GET /` — paginated turnaround list with status filtering.
- `GET /:turnaroundId` — retrieve a tenant turnaround.
- `GET /:turnaroundId/tasks` — paginated task list with status/category/priority filters.
- `POST /:turnaroundId/tasks` — create a ground-service task.
- `PATCH /tasks/:taskId/status` — progress, block, complete, or cancel a task.
- `PATCH /:turnaroundId/status` — start, disrupt, complete, or cancel a turnaround.
- `GET /:turnaroundId/readiness` — administrative task completion summary.
- `GET /:turnaroundId/events` — append-only turnaround/task audit history.

## Task categories

Cleaning, catering, refuelling, baggage handling, water service, waste service, technical inspection, pushback, boarding support, and an explicitly generic other category.

## Integrity and authorization

- Organization IDs are derived only from authenticated membership context.
- Every turnaround, task, and event query includes the active organization scope.
- A turnaround references an existing non-cancelled flight operation in the same organization.
- A task assignee must be an active member of the same organization; optional team labels are operator-entered metadata.
- A turnaround cannot be completed until at least one task exists and all tasks are completed or cancelled.
- Task and turnaround state changes plus their audit events are committed in MongoDB transactions. A replica set or sharded cluster is required.
- Event records reject update and delete operations.
- Passenger roles receive no ground operations permissions.

## Status lifecycle

Turnarounds: planned → in_progress → completed, with in_progress → disrupted → in_progress and cancellation paths. Completed/cancelled are terminal.

Tasks: pending → assigned → in_progress → completed; active work can be blocked, resumed, or cancelled through explicit allowed transitions. Completed/cancelled are terminal.

## Important boundaries

The readiness endpoint is an administrative summary of persisted task records only. It does not assert aircraft airworthiness, safety, regulatory compliance, dispatch release, or actual physical completion of a service. No live airport resource allocation, ramp sensors, fuel system integration, baggage handling system integration, aircraft maintenance system integration, automatic task creation, or real-time ground telemetry is included. Operators must record task progress accurately.

## Follow-up validation

CI covers lint, typecheck, unit tests, build, and formatting. Full MongoDB transaction integration tests, cross-tenant API integration tests, real airport service-provider integrations, operational frontend screens, and airport-specific turnaround rule configuration remain follow-up work.
