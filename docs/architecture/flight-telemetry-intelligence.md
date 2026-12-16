# Flight Telemetry & Intelligence

## Purpose

Milestone 15 adds a tenant-scoped, append-only observation store and a provider-neutral seam for aircraft-position integrations. It makes freshness and provenance explicit without implying external feeds are connected.

## Data contract

Each observation is tied to a flight operation in the authenticated organization. It stores latitude/longitude, observation time, optional altitude/ground speed/heading/on-ground state, source name, optional source record ID, classification, and recording user.

Coordinate and operational values are range-validated. A unique partial index makes source record IDs idempotent within an organization and source.

## API

All routes require bearer authentication, active organization membership, and permission. Organization ID comes from verified tenant context, never a request body.

- POST `/api/v1/flight-telemetry` — append an operator-entered or simulated observation for a departed, airborne, or landed operation.
- GET `/api/v1/flight-telemetry` — paginated tenant-scoped observations with optional operation/classification filters.
- GET `/api/v1/flight-telemetry/:operationId/latest` — latest observation and freshness classification.
- GET `/api/v1/flight-telemetry/provider-readiness` — configured-provider state and stored counts by provenance, scoped to the authenticated organization.

Permissions are `telemetry:read` and `telemetry:ingest`. Organization admins, airline operations, and airport operations receive these permissions; passengers do not.

## Freshness and provenance

The default freshness window is 180 seconds. Observations are classified at read time as `fresh`, `stale`, or `future-dated`.

The current authenticated ingestion endpoint accepts only `operator-entered` and `simulated`. The `provider-sourced` classification is reserved for a future verified adapter.

## Integration boundary

No ADS-B, FlightAware, OpenSky, aviationstack, ACARS, airline DCS, or airport common-use provider is configured.

Provider credentials, licensing, attribution, quotas, polling, retries, and provider normalization remain future integration work. The system is not an air traffic control, collision-avoidance, dispatch-release, or flight-safety system.

## Operational considerations

- Observations are append-only; corrections should arrive as new observations.
- MongoDB indexes support organization/operation/time retrieval and source deduplication.
- The ingest endpoint is for authenticated operational/manual or demo input, not direct public internet ingestion.
- Retention, archival, anomaly detection, provider health probes, and multi-provider conflict resolution remain future work.


## Provider readiness tenant boundary

Provider-readiness aggregation must match the active organization before grouping
observation classifications. Global cross-tenant counts are not returned. The
endpoint takes organization context from authentication and membership middleware,
not client-supplied parameters. M20 adds a tenant/classification/time index and
regression tests for distinct organization filters.
