export const permissions = [
  'organization:read', 'organization:manage',
  'members:read', 'members:manage',
  'flights:read', 'flights:operate',
  'airports:read', 'airlines:read',
  'audit:read',
] as const;
export type Permission = typeof permissions[number];
export type OrganizationRole = 'org_admin' | 'operations_manager' | 'airline_staff' | 'viewer';
const grants: Record<OrganizationRole, readonly Permission[]> = {
  org_admin: permissions,
  operations_manager: ['organization:read', 'members:read', 'flights:read', 'flights:operate', 'airports:read', 'airlines:read', 'audit:read'],
  airline_staff: ['organization:read', 'flights:read', 'flights:operate', 'airports:read', 'airlines:read'],
  viewer: ['organization:read', 'flights:read', 'airports:read', 'airlines:read'],
};
export function hasPermission(role: OrganizationRole, permission: Permission): boolean {
  return grants[role]?.includes(permission) ?? false;
}
