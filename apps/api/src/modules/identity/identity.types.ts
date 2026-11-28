export const organizationRoles = ['org_admin', 'airline_ops', 'airport_ops', 'passenger'] as const;
export type OrganizationRole = (typeof organizationRoles)[number];

export const permissions = [
  'organization:read', 'members:read', 'members:manage', 'flights:read', 'flights:write',
  'flights:status:update', 'airports:read', 'staff:read', 'bookings:read', 'bookings:create',
  'bookings:cancel', 'bookings:manage', 'tickets:read', 'profile:read',
  'baggage:read', 'baggage:create', 'baggage:status:update', 'baggage:reconcile',
  'crew:read', 'crew:create', 'crew:assign', 'ground:read', 'ground:manage', 'ground:task:update',
  'airport_resources:read', 'airport_resources:manage', 'gate_allocations:read', 'gate_allocations:manage',
  'operations:read', 'checkin:read', 'checkin:create', 'boarding:manage',
  'irops:read', 'irops:manage', 'irops:resolve', 'notifications:read', 'notifications:manage',
  'telemetry:read', 'telemetry:ingest',
] as const;
export type Permission = (typeof permissions)[number];

export const rolePermissions: Record<OrganizationRole, readonly Permission[]> = {
  org_admin: permissions,
  airline_ops: [
    'organization:read', 'members:read', 'flights:read', 'flights:write', 'flights:status:update',
    'airports:read', 'staff:read', 'bookings:read', 'bookings:manage', 'bookings:cancel',
    'tickets:read', 'baggage:read', 'baggage:create', 'baggage:status:update', 'baggage:reconcile',
    'crew:read', 'crew:create', 'crew:assign', 'ground:read', 'ground:manage', 'ground:task:update',
    'airport_resources:read', 'gate_allocations:read', 'gate_allocations:manage', 'operations:read',
    'checkin:read', 'checkin:create', 'boarding:manage',
    'irops:read', 'irops:manage', 'irops:resolve', 'notifications:read', 'notifications:manage',
    'telemetry:read', 'telemetry:ingest',
  ],
  airport_ops: [
    'organization:read', 'members:read', 'flights:read', 'flights:status:update', 'airports:read',
    'staff:read', 'baggage:read', 'baggage:create', 'baggage:status:update', 'baggage:reconcile',
    'crew:read', 'ground:read', 'ground:manage', 'ground:task:update',
    'airport_resources:read', 'airport_resources:manage', 'gate_allocations:read', 'gate_allocations:manage',
    'operations:read', 'checkin:read', 'checkin:create', 'boarding:manage',
    'irops:read', 'irops:manage', 'irops:resolve', 'notifications:read', 'notifications:manage',
    'telemetry:read', 'telemetry:ingest',
  ],
  passenger: [
    'organization:read', 'flights:read', 'airports:read', 'bookings:read', 'bookings:create',
    'bookings:cancel', 'tickets:read', 'profile:read', 'checkin:read', 'checkin:create',
  ],
};
