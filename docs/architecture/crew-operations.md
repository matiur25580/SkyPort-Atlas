# Crew & Staff Operations

## Scope

This milestone adds an organization-scoped crew directory, qualification metadata, flight-operation assignments, duty-window conflict checks, assignment lifecycle actions, and append-only crew audit events.

## API

All routes are mounted below `/api/v1/crew` and require a valid bearer session plus `X-Organization-Id`.

- `GET /` — paginated crew directory with status, crew type, and text filters
- `POST /` — create a crew profile and qualification metadata
- `GET /:crewMemberId/events` — append-only audit history
- `GET /assignments?operationId=...` — list organization assignments, optionally scoped to one operation
- `POST /assignments` — assign an eligible crew member to a tenant flight operation
- `PATCH /assignments/:assignmentId/status` — confirm or cancel an active assignment

## Integrity and authorization

- Organization IDs are always derived from authenticated membership context, never accepted from request bodies.
- Every crew member, assignment, and event is tenant-scoped.
- Assignment requires an active crew profile, matching crew category, and a current role qualification (pilot licence for captain/first officer; cabin safety for cabin crew).
- Overlapping active duty windows for the same crew member are rejected.
- Assignment and event writes use MongoDB transactions; a replica set or sharded cluster is required.
- Role permissions separate directory read, profile creation, and assignment management.
- Event records reject update and delete operations.

## Important boundaries

This is an operational roster and conflict-prevention foundation, not a flight-safety or regulatory compliance system. Qualification codes and date checks are deliberately minimal metadata controls; they do not validate licence authenticity, jurisdiction-specific flight/duty-time rules, type-rating applicability, medical fitness, visa/work authorization, or regulator requirements. Duty windows are supplied by authorized operators and are not automatically inferred from schedules. No real staff records or external crew-system data are imported.

## Follow-up validation

The repository CI covers static checks, unit tests, and build. Full MongoDB transaction integration tests, cross-tenant API tests, regulator-specific duty/rest calculations, crew frontend screens, and external airline crew-management integrations remain follow-up work.
