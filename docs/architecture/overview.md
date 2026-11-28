# Architecture Overview

SkyPort Atlas is a TypeScript monorepo with independently deployable web and API applications plus shared contracts.

- `apps/web`: React presentation layer. It must not own authorization decisions or operational business rules.
- `apps/api`: Express transport layer, application services, domain modules, persistence adapters, and integration boundaries.
- `packages/contracts`: stable API and shared type contracts.

## Backend module convention

```text
modules/<domain>/
  <domain>.routes.ts
  <domain>.controller.ts
  <domain>.service.ts
  <domain>.repository.ts
  <domain>.schema.ts
  <domain>.types.ts
```

Routes handle HTTP concerns; controllers translate requests; services enforce use cases and invariants; repositories isolate persistence.

## Cross-cutting boundaries

- Configuration is parsed once at process startup.
- API responses use a stable success/error envelope.
- Logging redacts credentials and tokens.
- Request validation belongs at transport boundaries.
- Authentication and tenant context will be introduced before tenant-owned business data.
- Aviation providers must be hidden behind adapters and expose source, retrieval time, and freshness metadata.

## Time and geography

Persist event instants in UTC. Keep each airport's IANA timezone (for example, `Asia/Kolkata`) as reference data and convert only at presentation and schedule-rule boundaries.

## Data provenance

Every operational dataset must identify whether it is provider-sourced, manually entered, seeded, or simulated. Demo telemetry must never be presented as verified aircraft telemetry.
