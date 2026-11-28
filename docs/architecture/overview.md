# Architecture Overview

SkyPort Atlas is a TypeScript monorepo with independently deployable web and API applications plus shared contracts.

- apps/web: React presentation layer; no authorization or operational business rules.
- apps/api: Express transport layer, application services, domain modules, persistence adapters, and integration boundaries.
- packages/contracts: stable API and shared type contracts.

## Backend module convention

Routes handle HTTP concerns; services enforce use cases and invariants; persistence models define storage constraints.

## Cross-cutting boundaries

- Configuration is parsed once at process startup.
- API responses use a stable success/error envelope.
- Logging redacts credentials and tokens.
- Request validation belongs at transport boundaries.
- Authentication and tenant context must be introduced before tenant-owned business data or operational write endpoints.
- Aviation providers must be hidden behind adapters and expose source, retrieval time, and freshness metadata.

## Identity and authorization

- Access JWTs are short-lived; opaque refresh tokens are hashed at rest and rotated.
- Session state is checked on authenticated requests so logout/revocation takes effect immediately.
- Organization roles are membership-scoped and map to server-owned permissions.
- A requested organization ID is only a selector. The API verifies active membership before setting tenant context.
- Tenant-owned database queries must include the established organization ID; client-provided IDs must never be trusted as authorization.
- Audit events are append-only at the application model boundary.

See identity-and-access.md for details.

## Time and geography

Persist event instants in UTC. Keep each airport's IANA timezone (for example, Asia/Kolkata) as reference data and convert only at presentation and schedule-rule boundaries.

## Data provenance

Every operational dataset must identify whether it is provider-sourced, manually entered, seeded, or simulated. Demo telemetry must never be presented as verified aircraft telemetry.
\n\n## Tenant-scoped flight operations\n\nThe shared Flight schedule remains a global reference record. Each organization manages a separate FlightOperation overlay keyed by (organizationId, flightId). The API derives tenant context from an authenticated membership check; all operation and event queries include that organization ID. Operator status changes follow a finite transition graph, use optimistic concurrency, and create append-only event and audit records. No global schedule or provider-originated record is mutated by an organization operator.\n