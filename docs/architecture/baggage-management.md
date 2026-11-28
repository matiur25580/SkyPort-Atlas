# Baggage Management, Tracking & Reconciliation

## Milestone 7 scope

This milestone introduces a tenant-scoped baggage domain linked to an existing tenant flight operation and, where applicable, a confirmed booking and issued ticket. It is an operational record and reconciliation workflow; it is not a claim of live RFID, barcode-scanner, airport-system, or airline DCS integration.

## Domain boundaries

- A baggage record belongs to one organization and one tenant-owned flight operation.
- A bag may optionally reference a booking and ticket from the same organization and flight. Passenger identity is resolved through the booking/ticket relationship; clients cannot supply or override organization ownership.
- Store only the minimum passenger association needed for baggage operations. Do not duplicate passenger email or other unnecessary PII into baggage documents.
- Use a tenant-scoped, human-readable bag tag identifier with a unique index.
- Record bag type, checked weight/unit, routing airports, handling status, exception code, and timestamps with strict validation.
- Keep operational events append-only with actor, event type, timestamp, and safe metadata. Do not expose event mutation or deletion APIs.

## Lifecycle and reconciliation

The initial lifecycle is: accepted -> screened -> loaded -> in_transit -> arrived -> claimed. Exception paths include held, delayed, misrouted, and lost; returned is a terminal operational outcome. The implementation must define allowed transitions centrally and reject invalid transitions with HTTP 409.

Reconciliation must compare expected bags (valid checked-bag records associated with confirmed bookings/tickets) against flight-operation handling records. Report missing-at-origin, not-loaded, unexpected, misrouted, and unresolved exception counts without inventing scan events. A reconciliation result is derived from persisted records and should include the time and criteria used.

## API and access control

All endpoints are mounted below /api/v1/baggage behind authentication and tenant context middleware. Every query and mutation is constrained by the server-derived organization ID. Define explicit permissions for baggage read, create/accept, status updates, and reconciliation; assign the least privilege practical roles. Pass organization ID only from authenticated tenant context, never request bodies or query strings.

Expected endpoints:
- create/accept a bag and list/search bags with pagination and filters;
- retrieve a bag and its append-only event history;
- apply a validated lifecycle transition;
- run a flight-operation reconciliation summary.

## Reliability and testing

- Use MongoDB transactions for multi-document changes that must atomically update baggage state and append its event; deployment requires a replica set or sharded cluster.
- Add tenant/flight/booking/ticket consistency checks, unique indexes, input schemas, pagination limits, and safe error responses.
- Test transition rules, tag uniqueness assumptions, booking/ticket association validation, reconciliation outcomes, and tenant isolation.
- Do not create synthetic scan events or imply physical tracking. Scanner/airline/airport integrations remain explicit future adapters.

## Explicitly out of scope

Live RFID/barcode hardware, airport baggage handling system integration, airline DCS/GDS synchronization, passenger notifications, claims/compensation, customs/security decisions, and real-world bag location telemetry. Demo fixtures, if added, must be clearly labelled synthetic.
