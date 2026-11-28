# SkyPort Atlas

**Global International Aviation Operations & Flight Intelligence Platform**

SkyPort Atlas is an enterprise-oriented MERN platform for managing major international airports, international flight operations, passenger services, airport workforce, and aviation intelligence.

> **Data integrity principle:** the platform distinguishes verified provider data, operator-entered records, and simulated demonstration data. It never presents simulated telemetry as live aircraft data.

## Milestone 1 — Foundation

This repository is being established as a TypeScript monorepo with:
- React + TypeScript + Vite web application
- Node.js + Express + TypeScript API
- MongoDB/Mongoose infrastructure boundary
- Environment validation and centralized error handling
- Health/readiness endpoints
- Security middleware and explicit CORS configuration
- Structured logging, request IDs, and API versioning
- Unit/integration test foundations
- Dockerfiles and local Docker Compose
- CI checks and contributor documentation

## Repository layout

```text
apps/
  api/       Express API
  web/       React application
packages/
  config/    Shared TypeScript and lint configuration
  contracts/ Shared API contracts and validation schemas
  logger/    Structured logging primitives
infra/
  docker/   Container configuration
docs/
  architecture/ Architecture decisions and system boundaries
  development/  Local development and contribution guides
```

## Quick start

Prerequisites: Node.js 22+, pnpm 9+, Docker (optional).

```bash
corepack enable
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
pnpm dev
```

For a local MongoDB instance:

```bash
docker compose up -d mongodb
```

## Development status

Milestone 1 establishes the engineering foundation only. Airport, airline, flight, passenger, booking, and telemetry domains will be added in subsequent milestones after their contracts and data provenance rules are defined.

## Data and safety boundaries

- Airport and flight schedules must be sourced from maintained, appropriately licensed datasets/providers or clearly labeled fixtures.
- Flight positions and aircraft telemetry require an authorized aviation data provider.
- Passenger, staff, crew, and booking records are private operational data; demo fixtures must be synthetic.
- Fuel, passenger manifests, crew assignments, and counter queues are not assumed to be publicly available.
- This application is an operational management and informational platform, not an air traffic control or flight-safety system.

## License

No license has been selected yet. All rights reserved until a license is added by the repository owner.
