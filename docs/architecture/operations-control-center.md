# Operations Control Center

## Purpose

A read-only, tenant-scoped operational summary for airline and airport operations teams. It consolidates persisted records from flight operations, ground turnarounds/tasks, baggage, crew assignments, and airport resource allocations.

## API

`GET /api/v1/operations-control/overview?windowHours=24`

- Requires authentication, active organization membership, and `operations:read`.
- `windowHours` is an integer from 1 to 72 and defaults to 24.
- Every count and list query is filtered by the organization ID from authenticated tenant context.
- Returns operational counters, up to 12 upcoming flight operations in the requested time window, the evaluation timestamp, and provenance metadata.

## Metric definitions

- Active flights: scheduled, boarding, departed, in-air, and delayed tenant flight operations.
- Delayed/cancelled flights: exact persisted operation status counts.
- Active/disrupted turnarounds: persisted turnaround lifecycle statuses.
- Open/blocked/urgent tasks: task records in pending, assigned, in-progress, or blocked states; urgent counts are restricted to open tasks.
- Baggage exceptions: bags whose persisted status is held, delayed, misrouted, or lost.
- Active crew assignments: assigned/confirmed duties whose duty end is after evaluation time.
- Active crew: tenant crew member records with active status.
- Available/maintenance resources: persisted gate/stand inventory status.
- Active allocations: planned, confirmed, or active allocations whose end time is in the future.

## Provenance and limitations

This is a persisted-record dashboard, not a live operations feed. It does not ingest ADS-B, ACARS, A-CDM, airport resource databases, baggage handling systems, crew scheduling systems, or weather providers. The dashboard must not be used for flight safety, dispatch release, airside movement authority, or regulatory decisions. A record count is not proof that the underlying real-world condition is current or independently verified.

No passenger PII, crew names, credentials, or sensitive manifest data are returned by this endpoint.
