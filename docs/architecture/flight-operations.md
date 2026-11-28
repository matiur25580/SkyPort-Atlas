# Tenant-scoped flight operations

Milestone 5 introduces an organization-owned operational record around the global flight schedule reference. The reference `Flight` remains shared and read-only; each tenant's `FlightOperation` is isolated by the server-derived organization context.

## Security boundary

- Every endpoint requires a valid bearer access token and active organization membership via `X-Organization-Id`.
- The organization ID is only a selector. `requireTenantContext` verifies membership in MongoDB and derives role permissions server-side.
- Every read, update, and event query includes the verified organization ID. A client cannot provide an organization ID in the request body.
- Creation requires `flights:write`; status changes require `flights:status:update`; reads require `flights:read`.
- Operator identity comes from the verified access token, never from the request body.
- Operation events are append-only and record actor, tenant, operation, transition, note, and timestamp.

## API

All endpoints require `Authorization: Bearer <access-token>` and `X-Organization-Id: <organization-id>`.

- `GET /api/v1/flight-operations?status=&page=1&limit=25`
- `POST /api/v1/flight-operations` with `flightId`, optional `terminal`, `gate`, and `operationalNote`
- `PATCH /api/v1/flight-operations/:operationId/status` with `status` and optional `note`
- `GET /api/v1/flight-operations/:operationId/events`

## Lifecycle

Allowed transitions: scheduled → boarding/delayed/cancelled; boarding → departed/delayed/cancelled; departed → in_air; in_air → landed; delayed → boarding/departed/cancelled. Landed and cancelled are terminal states. Invalid transitions return HTTP 409.

## Data integrity

A tenant operation references an existing global flight schedule, but does not modify the shared reference schedule. Unique organization/flight indexing prevents duplicate operational records for the same tenant. Event append and state mutation occur in one MongoDB transaction; deployments must use a replica set or sharded cluster supporting transactions.

This is an operational workflow foundation, not an air traffic control or flight-safety system. It does not claim live telemetry, actual aircraft positions, or real-world gate assignments.
