# Identity, Organizations, Tenant Isolation, and RBAC

## Scope

Milestone 4 adds account authentication, organization creation and membership, refresh-session rotation/revocation, tenant membership checks, role-derived permissions, and append-only audit records. It is an identity and authorization foundation, not a complete enterprise identity-provider integration.

## Authentication lifecycle

- Registration normalizes email, enforces a 12–128 character password, hashes passwords with bcryptjs (cost factor 12), creates an organization, and grants its creator the org_admin role.
- Login returns a short-lived HS256 access JWT (default 15 minutes) and sets an opaque refresh token in an HttpOnly cookie.
- Refresh tokens are random opaque values; only SHA-256 hashes are persisted. A refresh consumes the current session and issues a replacement in the same token family.
- Reuse of a previously rotated refresh token revokes active sessions in that family.
- Logout revokes the current refresh session. Authentication checks session state as well as JWT signature/expiry, so a revoked session's access token is rejected.
- Access tokens are returned in the JSON response and should be held in memory by browser clients. Refresh cookies are HttpOnly, SameSite=Strict, scoped to /api/v1/auth, and Secure in production.
- Auth routes use an IP-based in-process rate limit. Multi-instance deployments should configure a shared rate-limit store and upstream abuse controls.

## Organization and tenant boundaries

An account can have memberships in multiple organizations. A role belongs to a specific membership, not to the user globally.

Tenant-scoped routes must authenticate the user and resolve an active membership for the requested organization. The organization ID is a selector only: it is never proof of authorization. requireOrganizationMembership verifies the authenticated user/organization pair against MongoDB and rejects suspended or unrelated memberships.

For routes using X-Organization-Id, requireTenantContext performs the same database membership check. Do not add tenant-owned queries until this middleware (or the path-scoped membership guard) has established request.tenant; every tenant-owned query must include request.tenant.organizationId in its filter.

The airport, airline, and flight schedule read APIs remain global reference/schedule queries in this milestone. They are not yet tenant-owned operational records. Tenant-specific write workflows are deferred until they explicitly use the tenant context and audit trail.

## Roles and permissions

| Role | Intended audience | Permission boundary |
|---|---|---|
| org_admin | Organization owner/admin | All currently defined organization permissions |
| airline_ops | Airline operations team | Flight read/write/status update, airport read, staff read, member read |
| airport_ops | Airport operations team | Flight read/status update, airport read, staff read, member read |
| passenger | Passenger account | Flight/airport read, own booking read, profile read |

Permissions are derived server-side from a fixed role map. Clients cannot submit a permission array or self-assign org_admin. Only an organization admin can add an existing account to an organization, and member assignment is restricted to non-admin operational/passenger roles.

## Audit trail

Registration, successful login, refresh rotation, refresh-token reuse detection, logout, and organization member addition write audit events. The audit model rejects update/delete operations; it is append-only at the application model boundary. Production deployments should also enforce append-only access at the database role level and define retention/export policies.

## API

- POST /api/v1/auth/register
- POST /api/v1/auth/login
- POST /api/v1/auth/refresh
- POST /api/v1/auth/logout
- GET /api/v1/auth/me
- GET /api/v1/auth/organizations
- GET /api/v1/organizations/:organizationId/members
- POST /api/v1/organizations/:organizationId/members

Member-management routes require an active organization membership and the corresponding members:read or members:manage permission.

## Operational security and remaining work

- Set a unique random JWT_ACCESS_SECRET (at least 32 characters) in every environment; production startup rejects the local development default.
- Use HTTPS in production. The cookie settings assume the web and API are deployed same-site; cross-site deployment requires an explicit cookie/CSRF design rather than weakening SameSite by default.
- Configure a shared rate-limit store for horizontally scaled API instances.
- Add email verification, password reset/change, MFA/SSO, organization invitations, membership revocation endpoints, platform-admin governance, and a database-level audit retention strategy before claiming full enterprise identity lifecycle coverage.
- Configure MongoDB backups, least-privilege database credentials, secret rotation, and security monitoring for production.
