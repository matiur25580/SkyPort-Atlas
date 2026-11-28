# Passenger Check-in and Boarding

## Scope

Adds tenant-scoped check-in and boarding-pass workflows on confirmed bookings and issued tickets. This application workflow does not connect to airline departure-control systems, airport common-use systems, biometric gates, or regulatory identity verification.

## Lifecycle

- Booking must be confirmed and every passenger must have one issued ticket.
- Check-in is available only while the tenant flight operation is scheduled or boarding and the shared flight's scheduled departure remains in the future.
- One boarding pass is created per issued ticket. A unique tenant/ticket index prevents duplicate passes.
- Repeating check-in for a passenger with a valid pass is idempotent and returns that pass.
- A pass can be marked boarded only while the tenant flight operation is in boarding status.
- Passes and events retain actor and timestamp metadata. Events are append-only at the application model boundary.

## Tenant and privacy controls

- Every query is constrained by authenticated organization context.
- Passenger self-service is restricted to bookings owned by the authenticated user.
- Operational roles with booking-management permission can perform assisted check-in and inspect tenant bookings.
- Only airline operations, airport operations, and organization administrators can mark passengers boarded.
- Pass references are opaque identifiers, not signed travel credentials or scannable QR security tokens.
- Passenger names and email addresses are not copied into boarding-pass records.

## API

- POST /api/v1/check-in/bookings/:bookingId/check-in
- GET /api/v1/check-in/bookings/:bookingId/boarding-passes
- GET /api/v1/check-in/bookings/:bookingId/check-in-events
- PATCH /api/v1/check-in/boarding-passes/:boardingPassId/board

## Boundaries

No seat assignment, baggage-drop integration, boarding-group policy, document/visa verification, payment verification, DCS sync, QR signing, gate scanner integration, notification delivery, or real-world passenger manifest import is included. Multi-document writes use MongoDB transactions and require a replica set or sharded cluster.
