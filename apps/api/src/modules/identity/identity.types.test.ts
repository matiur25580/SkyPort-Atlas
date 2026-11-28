import { describe, expect, it } from 'vitest';
import { permissions, rolePermissions } from './identity.types.js';

describe('organization role permissions', () => {
  it('grants organization administrators the complete permission set', () => {
    expect(rolePermissions.org_admin).toEqual(permissions);
  });
  it('limits passenger access to read-only passenger capabilities', () => {
    expect(rolePermissions.passenger).toContain('bookings:read');
    expect(rolePermissions.passenger).toContain('flights:read');
    expect(rolePermissions.passenger).not.toContain('flights:write');
    expect(rolePermissions.passenger).not.toContain('members:manage');
  });
  it('grants airport operations ground turnaround and task permissions but not passenger access', () => {
    expect(rolePermissions.airport_ops).toContain('ground:read');
    expect(rolePermissions.airport_ops).toContain('ground:manage');
    expect(rolePermissions.passenger).not.toContain('ground:read');
  });
  it('keeps airport operations from changing flight schedules', () => {
    expect(rolePermissions.airport_ops).toContain('flights:status:update');
    expect(rolePermissions.airport_ops).not.toContain('flights:write');
  });
});
