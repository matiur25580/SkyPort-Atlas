export const organizationRoles = ['org_admin', 'airline_ops', 'airport_ops', 'passenger'] as const;
export type OrganizationRole = (typeof organizationRoles)[number];
export const permissions = [
  'organization:read', 'members:read', 'members:manage',
  'flights:read', 'flights:write', 'flights:status:update',
  'airports:read', 'staff:read', 'bookings:read', 'profile:read',
] as const;
export type Permission = (typeof permissions)[number];
export const rolePermissions: Record<OrganizationRole, readonly Permission[]> = {
  org_admin: permissions,
  airline_ops: ['organization:read', 'members:read', 'flights:read', 'flights:write', 'flights:status:update', 'airports:read', 'staff:read'],
  airport_ops: ['organization:read', 'members:read', 'flights:read', 'flights:status:update', 'airports:read', 'staff:read'],
  passenger: ['organization:read', 'flights:read', 'airports:read', 'bookings:read', 'profile:read'],
};
