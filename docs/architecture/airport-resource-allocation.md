# Airport Resource & Gate Allocation Management

## Scope

Tenant-owned resource records for gates and remote stands, plus time-bounded allocations linking a resource to a tenant flight operation. Airport reference records remain shared and read-only.

## API

All routes use `/api/v1/airport-resources` and require an authenticated session and active `X-Organization-Id` membership.

- `GET /` — paginated resources with airport, type, status, and code filters.
- `POST /` — create a gate or remote stand against an existing shared airport.
- `PATCH /:resourceId/status` — set available, closed, or maintenance.
- `GET /:resourceId/events` — resource and allocation event history.
- `GET /allocations` — paginated allocation search by resource, operation, status, and time range.
- `POST /allocations` — reserve a resource for a tenant flight operation and time window.
- `PATCH /allocations/:allocationId/status` — confirm, activate, release, or cancel.

## Integrity and concurrency

- Organization ownership comes only from authenticated tenant context.
- Resource codes are unique per organization, airport, and resource type.
- Resources must reference an existing shared airport.
- Allocations require an available resource and a non-cancelled pre-departure operation in the same organization.
- Resource airport must match the flight origin airport.
- Windows are half-open `[startAt, endAt)`; adjacent reservations are allowed and overlapping planned, confirmed, or active allocations are rejected.
- Allocation transactions increment a private resource version before conflict checking. The shared resource write creates a MongoDB transaction write-conflict point for concurrent reservations on the same resource.
- Resources cannot be closed or placed in maintenance while a current/future planned, confirmed, or active allocation exists.
- Allocation state changes and append-only event writes are atomic. Transactions require a replica set or sharded cluster.

## Lifecycle and permissions

Allocations: planned → confirmed → active → released. Planned/confirmed may be cancelled; released/cancelled are terminal. Resources may be available, closed, or in maintenance.

Organization admins have all permissions. Airport operations manage resource inventory and allocations. Airline operations can read resources and manage allocations. Passengers have no access.

## Boundaries

This is an operator-entered allocation register, not a live airport collaborative decision-making (A-CDM) system. It does not integrate with airport operational databases, airline departure control systems, stand guidance, surface movement radar, runway allocation, safety systems, or occupancy sensors. It does not verify physical gate availability or aircraft compatibility beyond matching the flight origin airport. It is not a safety-critical dispatch or airside movement authority.

## Follow-up validation

CI covers lint, typecheck, unit tests, build, and formatting. Production rollout still requires transaction-capable MongoDB, tenant-isolation and concurrent-allocation API integration tests, airport-specific compatibility rules, and operational UI workflows.
