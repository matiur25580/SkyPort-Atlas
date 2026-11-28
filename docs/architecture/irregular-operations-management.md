# Irregular Operations (IROPS) Management

## Scope

IROPS provides tenant-scoped disruption case management for operator-recorded
delays, cancellations, diversions, and other irregular operations. A case is
linked to a tenant flight operation and its shared flight reference. It supports
severity, a human-authored recovery plan, affected booking references, status
progression, and append-only audit events.

## API

All routes require a valid access token and active organization context via
`X-Organization-Id`.

- `POST /api/v1/irops` — create a disruption case (`irops:manage`)
- `GET /api/v1/irops` — filtered, paginated cases (`irops:read`)
- `GET /api/v1/irops/:disruptionId` — tenant-scoped case detail
- `GET /api/v1/irops/:disruptionId/events` — append-only event history
- `PATCH /api/v1/irops/:disruptionId/status` — validated lifecycle transition
  (`irops:resolve`)
- `POST /api/v1/irops/:disruptionId/affected-bookings` — record impacted active
  bookings (`irops:manage`)

## Lifecycle

`open → investigating → recovery_in_progress → resolved → closed`. Open cases
may move directly to recovery, resolution, or closure where operationally
justified. Resolved cases may return to investigation when new work is required.
Closed cases are terminal.

## Data integrity and security

- Organization scope is always derived from authenticated membership, never
  accepted from request bodies.
- Operations and bookings are validated against the same organization; booking
  flight references must match the operation's flight.
- Passenger names, emails, ticket numbers, and manifests are not copied into
  disruption records.
- Disruption events are append-only and state changes plus events use MongoDB
  transactions.
- Transactional writes require MongoDB replica-set or sharded-cluster deployment.
- Delay estimates, severity, diversion airport codes, affected bookings, and
  recovery plans are operator-entered records, not independently verified data.
- This module does not issue refunds, rebook passengers, change ticket/seat
  inventory, update flight operational status, dispatch aircraft, or provide
  safety/dispatch decisions.
