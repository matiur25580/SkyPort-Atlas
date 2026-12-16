# Provider Ingestion Control Plane & Operational Monitoring

## Purpose

This milestone adds a tenant-scoped operational ledger for future licensed aviation provider ingestion. It makes ingestion outcomes observable without enabling an unreviewed external provider or claiming live aircraft data.

## Run ledger

Each ingestion attempt is represented by an append-only record containing provider ID, organization, optional flight-operation reference, correlation ID, trigger type, lifecycle status, start/end timestamps, fetched/inserted/duplicate/rejected counts, retry count, and a normalized failure code.

The ledger intentionally excludes raw provider payloads, credentials, request headers, passenger information, and arbitrary exception messages. Provider-readiness classification counts are aggregated only after matching the authenticated organization ID; the endpoint never returns a global cross-tenant count. Failure codes are allowlisted; unknown values collapse to UNKNOWN_PROVIDER_FAILURE.

## API

GET /api/v1/flight-telemetry/provider-runs?page=1&limit=20&providerId=...&status=failed

GET /api/v1/flight-telemetry/provider-readiness

Requires bearer authentication, active organization membership, and telemetry:read. Organization scope comes only from authenticated membership context. The API returns paginated run metadata only.

Future adapter workers can persist an attempt through recordProviderIngestionRun. Run records are immutable and indexed by tenant, provider, and start time. Correlation IDs are unique within an organization.

## Operational interpretation

- succeeded: adapter completed without rejected observations.
- partial: adapter completed with some rejected observations.
- failed: the run could not complete.
- skipped: the run was intentionally not attempted.
- queued and running: work has not completed.

Counts are operational accounting, not proof of aircraft identity, positional accuracy, or data completeness. A zero-result run is not proof that no aircraft were operating.

## Security and activation boundary

No provider adapter is activated by this milestone. No external URL is accepted from a user, no outbound network fetch is performed, and no credential is stored. A concrete provider must be selected and reviewed for licensing, attribution, terms, quotas, authentication, retention, and regional availability before a worker is enabled. Secrets must be injected from deployment secret management.

This is an observability/control-plane foundation, not a live feed, flight-safety alerting service, ATC tool, collision-avoidance system, or dispatch-release system.


## Tenant isolation regression — M20

The provider-readiness endpoint receives its organization ID only from verified tenant middleware. Its aggregation pipeline begins with an organization ObjectId match before grouping by classification. A compound organization/classification/observation-time index supports the scoped query. Unit regression tests verify that separate organization IDs generate distinct first-stage filters. No global readiness aggregation is exposed.
