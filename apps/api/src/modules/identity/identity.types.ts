export const organizationRoles = ['org_admin', 'airline_ops', 'airport_ops', 'passenger'] as const;
export type OrganizationRole = (typeof organizationRoles)[number];

export const permissions = [
  'organization:read', 'members:read', 'members:manage', 'flights:read', 'flights:write',
  'flights:status:update', 'airports:read', 'staff:read', 'bookings:read', 'bookings:create',
  'bookings:cancel', 'bookings:manage', 'tickets:read', 'profile:read',
  'baggage:read', 'baggage:create', 'baggage:status:update', 'baggage:reconcile',
  'crew:read', 'crew:create', 'crew:assign', 'ground:read', 'ground:manage', 'ground:task:update',
] as const;
export type Permission = (typeof permissions)[number];

export const rolePermissions: Record<OrganizationRole, readonly Permission[]> = {
  org_admin: permissions,
  airline_ops: [
    'organization:read', 'members:read', 'flights:read', 'flights:write', 'flights:status:update',
    'airports:read', 'staff:read', 'bookings:read', 'bookings:manage', 'bookings:cancel',
    'tickets:read', 'baggage:read', 'baggage:create', 'baggage:status:update', 'baggage:reconcile',
    'crew:read', 'crew:create', 'crew:assign', 'ground:read', 'ground:manage', 'ground:task:update',
  ],
  airport_ops: [
    'organization:read', 'members:read', 'flights:read', 'flights:status:update', 'airports:read',
    'staff:read', 'baggage:read', 'baggage:create', 'baggage:status:update', 'baggage:reconcile',
    'crew:read', 'ground:read', 'ground:manage', 'ground:task:update',
  ],
  passenger: [
    'organization:read', 'flights:read', 'airports:read', 'bookings:read', 'bookings:create',
    'bookings:cancel', 'tickets:read', 'profile:read',
  ],
};
