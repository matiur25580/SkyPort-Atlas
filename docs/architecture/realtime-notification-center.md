# Real-time Notification Center

## Scope

The notification center provides organization-scoped persisted alerts and
near-real-time delivery over Server-Sent Events (SSE). It currently publishes
notifications for flight-operation status changes; baggage creation and status
changes; crew assignment creation and status changes; gate allocation creation
and status changes; airport resource status changes; and irregular-operations
case creation, status changes, and affected-booking updates. The transport is
server-to-client; commands such as marking notifications read remain
authenticated HTTP requests.

## API

All endpoints require a valid access token and active organization membership.
The organization is resolved from the authenticated `X-Organization-Id`
context; request bodies cannot select a tenant.

- `GET /api/v1/notifications?page=1&limit=25&unreadOnly=false` — paginated inbox
  and unread count.
- `GET /api/v1/notifications/stream` — SSE stream; emits `notification` events
  and periodic comments as keep-alives.
- `PATCH /api/v1/notifications/:notificationId/read` — mark one notification
  read for the current member.
- `PATCH /api/v1/notifications/read-all` — mark all notifications read for the
  current member.

## Security and delivery

Notification documents contain operational summaries and resource references,
not passenger names, email addresses, booking manifests, credentials, or raw
provider payloads. Reads and updates are tenant-filtered. Read receipts are
tracked per member, so one operator marking an alert read does not clear another
operator’s inbox. Operational roles receive `notifications:read` and
`notifications:manage`; passenger memberships do not.

Notifications are persisted before being emitted. The current event fan-out
uses an in-process event emitter, so live delivery is local to one API process.
Persisted inbox history remains available after reconnects and across process
restarts. A multi-instance deployment needs a shared pub/sub adapter (for
example Redis) before SSE events can be fanned out across instances. SSE clients
reconnect and refresh the inbox to recover missed events.

## Data provenance and limitations

Alerts are generated from persisted operator-entered actions in the integrated
operations modules. This milestone does not connect ADS-B, ACARS, weather,
airport common-use systems, baggage handling systems, or external notification
providers. It does not send email, SMS, or push notifications. It is not a
safety-critical alerting or dispatch-release system.
