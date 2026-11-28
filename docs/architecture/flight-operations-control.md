# Tenant-Scoped Flight Operations & Disruption Control

## Design boundary

The shared `Flight` collection remains a schedule/reference record. An organization does not mutate the global schedule or provider-sourced flight status. Instead, it creates one `FlightOperation` overlay per `(organizationId, flightId)`. The initial status is copied from the shared schedule and marked `inherited-reference`; subsequent operator changes are marked `operator-entered`.

Every route authenticates the user and resolves `X-Organization-Id` through `requireTenantContext`. The organization identifier is only a selector. Membership and organization status are re-checked in MongoDB, and every operation/event query includes the verified `request.tenant.organizationId`.

## Endpoints

All endpoints require a bearer access token and `X-Organization-Id`.

| Method | Endpoint                                          | Permission              | Purpose                                                             |
| ------ | ------------------------------------------------- | ----------------------- | ------------------------------------------------------------------- |
| GET    | `/api/v1/operations/flights`                      | `flights:read`          | Tenant-scoped list, status filter, flight-number search, pagination |
| POST   | `/api/v1/operations/flights`                      | `flights:write`         | Create an organization operations overlay for an existing flight    |
| GET    | `/api/v1/operations/flights/:operationId`         | `flights:read`          | Read one tenant operation                                           |
| GET    | `/api/v1/operations/flights/:operationId/events`  | `flights:read`          | Read append-only status history                                     |
| PATCH  | `/api/v1/operations/flights/:operationId/status`  | `flights:status:update` | Apply a validated operational status transition                     |
| PATCH  | `/api/v1/operations/flights/:operationId/details` | `flights:write`         | Update gate, terminal, estimated times, or note                     |

Creation accepts `{ "flightId": "<Mongo ObjectId>" }`. A duplicate organization/flight overlay returns HTTP 409. The same shared flight may have independent operations overlays for different organizations.

Status transition accepts `nextStatus`, optional `reason`, and optional `occurredAt`. A reason is mandatory for `delayed` and `cancelled`; future event times are rejected. Details updates accept terminal, gate, estimated departure/arrival instants, and an operational note.

## Status transition graph

- `scheduled → boarding | delayed | cancelled`
- `boarding → departed | delayed | cancelled`
- `departed → in_air`
- `in_air → landed`
- `delayed → scheduled | boarding | cancelled`
- `landed` and `cancelled` are terminal states.

The API records actual departure and arrival instants when the corresponding transitions occur, unless already supplied. Updates use Mongoose optimistic concurrency; conflicting writes return HTTP 409 and require the operator to reload.

## Audit and data provenance

Each operation status change writes an immutable `FlightOperationEvent` with tenant, actor, previous/next status, source, reason, occurred time, and recorded time. Application audit records are written through the existing append-only audit model. Gate/time/note changes are audited as well.

The operations overlay is organization-entered operational data. It is not an ADS-B feed, airline dispatch system, air traffic control record, or safety-critical control surface. Provider-sourced schedule fields remain read-only and retain their original provenance. No live aircraft position, fuel telemetry, passenger manifest, or real-world gate assignment is fabricated.

## Validation and remaining concerns

Model tests cover required references, valid statuses/provenance, and time ordering. Rule tests cover forward transitions and terminal-state rejection. Request validation tests cover identifiers, disruption reasons, and gate/terminal constraints. CI must validate lint, TypeScript, tests, build, and formatting on the current PR head.

The event and audit writes currently follow the successful operation save as separate MongoDB writes. Deployments requiring strict atomic consistency should move these writes to a transactional outbox backed by a MongoDB replica set, then add transaction-level integration tests. Production operations also require a documented operator authorization policy, data-retention policy, and integration review before connecting real dispatch systems.
