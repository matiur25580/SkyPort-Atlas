# Passenger Booking, Seat Inventory, and Ticketing

Milestone scope: tenant-scoped inventory, passenger booking holds, operator confirmation, ticket issuance, cancellation, and append-only lifecycle events. Payments/refunds, check-in, seat-map allocation, boarding passes, external airline reservation sync, and passenger imports are excluded.

All endpoints require authenticated membership and X-Organization-Id. The server derives tenant identity from verified membership; request-body organization IDs are not accepted. Passenger users can access only their own bookings; org_admin and airline_ops can configure inventory and confirm/manage bookings. A tenant-owned FlightOperation must exist before booking. Global Flight schedules remain read-only.

A hold reserves seats for 15 minutes. Confirmation atomically moves held seats to confirmed and issues one ticket per passenger. Cancellation releases the inventory; tickets already issued become void. Atomic conditional inventory updates prevent overselling. Booking, inventory, ticket and event writes use MongoDB transactions; use a replica set or sharded deployment. Expired holds are rejected on confirmation, but an expiry worker to release them is future work.

Passenger names/emails are personal data. Use synthetic development records. Before production add privacy notices, retention/deletion controls, access monitoring, encryption at rest/key management, and jurisdiction-specific compliance review. List responses omit passenger email addresses.

## API

All routes are under `/api/v1/bookings`:

- POST /inventory — bookings:manage; configure per-tenant capacity
- GET /inventory/:flightId — flights:read; inspect counts
- POST / — bookings:create; create 15-minute hold
- GET / — bookings:read; list own bookings or tenant bookings for operators
- GET /:bookingId — bookings:read; read booking
- PATCH /:bookingId/confirm — bookings:manage; confirm and issue tickets
- PATCH /:bookingId/cancel — bookings:cancel; cancel and release seats
- GET /:bookingId/tickets — tickets:read; ticket status
- GET /:bookingId/events — bookings:read; lifecycle history

Production follow-up: durable idempotent expiry worker, verified payment webhooks and idempotency keys, encrypted passenger PII, financial ledger, seat maps/SSR, ticket documents, and replica-set integration tests.
