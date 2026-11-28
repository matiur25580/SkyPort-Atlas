# Baggage Management, Tracking & Reconciliation

## Milestone 7 scope

This milestone adds tenant-scoped baggage records linked to an existing tenant flight operation and, optionally, a confirmed booking and issued ticket. These are operational records, not live RFID, barcode-scanner, airport-system, or airline DCS integrations.

## Domain and privacy

- Each bag belongs to one organization and one tenant-owned flight operation. Organization ownership is always derived from authenticated tenant context.
- Optional booking/ticket references must belong to the same organization and flight. Passenger email and unnecessary PII are not copied into baggage documents.
- Bag tags are human-readable and unique within a tenant. Records include bag type, weight/unit, origin/destination airport references, status, exception code, and handling timestamps.
- Handling events are append-only and record the actor, event type, previous/next status, timestamp, and bounded operational note.

## Lifecycle

Normal flow: accepted -> screened -> loaded -> in_transit -> arrived -> claimed. Exception states include held, delayed, misrouted, and lost. Returned and claimed are terminal. Invalid transitions return HTTP 409. This milestone records authorized status updates; it does not create fictional scanner events or assert physical location.

## API and permissions

All endpoints are mounted below /api/v1/baggage behind authentication and tenant-context middleware.

- POST /api/v1/baggage — accept/register a bag
- GET /api/v1/baggage — tenant-scoped paginated list and filters
- GET /api/v1/baggage/:baggageId — retrieve one tenant-scoped bag
- GET /api/v1/baggage/:baggageId/events — append-only history
- PATCH /api/v1/baggage/:baggageId/status — validated transition
- GET /api/v1/baggage/operations/:operationId/reconciliation — persisted status summary

Permissions are baggage:read, baggage:create, baggage:status:update, and baggage:reconcile. Organization IDs supplied by clients are never trusted.

## Reconciliation limits

The endpoint summarizes persisted baggage records by lifecycle status and identifies records without booking/ticket linkage. It deliberately reports missingAtOrigin as null: there is no authoritative expected-baggage/check-in manifest yet, and issued passenger tickets do not prove that a passenger checked a bag. Missing, unexpected, or not-yet-scanned bag counts must not be inferred until an authoritative manifest or scanner integration exists.

## Reliability and testing

Multi-document state/event writes use MongoDB transactions and therefore require a replica set or sharded cluster. Unique tenant bag-tag indexes, strict schemas, pagination limits, booking/ticket consistency checks, lifecycle-rule tests, and request-validation tests are included. Cross-tenant integration tests and full transaction-path tests remain validation work for this milestone.

## Out of scope

Live RFID/barcode hardware, airport baggage handling system integration, airline DCS/GDS synchronization, passenger notifications, claims/compensation, customs/security decisions, and real-world bag location telemetry. Any future fixtures must be labelled synthetic.
