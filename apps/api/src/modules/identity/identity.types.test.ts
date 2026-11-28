import { describe, expect, it } from 'vitest';
import { permissions, rolePermissions } from './identity.types.js';

describe('organization role permissions', () => {
  it('grants organization administrators the complete permission set', () => { expect(rolePermissions.org_admin).toEqual(permissions); });
  it('limits passenger access to passenger capabilities', () => {
    expect(rolePermissions.passenger).toContain('bookings:read');
    expect(rolePermissions.passenger).toContain('flights:read');
    expect(rolePermissions.passenger).toContain('checkin:create');
    expect(rolePermissions.passenger).toContain('checkin:read');
    expect(rolePermissions.passenger).not.toContain('boarding:manage');
    expect(rolePermissions.passenger).not.toContain('flights:write');
    expect(rolePermissions.passenger).not.toContain('members:manage');
  });
  it('grants airport operations ground turnaround and task permissions', () => {
    expect(rolePermissions.airport_ops).toContain('ground:read');
    expect(rolePermissions.airport_ops).toContain('ground:manage');
    expect(rolePermissions.passenger).not.toContain('ground:read');
  });
  it('keeps airport operations from changing flight schedules', () => {
    expect(rolePermissions.airport_ops).toContain('flights:status:update');
    expect(rolePermissions.airport_ops).not.toContain('flights:write');
  });
  it('grants airport operations inventory and allocation management', () => {
    expect(rolePermissions.airport_ops).toContain('airport_resources:manage');
    expect(rolePermissions.airport_ops).toContain('gate_allocations:manage');
  });
  it('allows airline operations to allocate but not administer airport resource inventory', () => {
    expect(rolePermissions.airline_ops).toContain('airport_resources:read');
    expect(rolePermissions.airline_ops).toContain('gate_allocations:manage');
    expect(rolePermissions.airline_ops).not.toContain('airport_resources:manage');
  });
  it('grants operations overview access to operational roles but not passengers', () => {
    expect(rolePermissions.org_admin).toContain('operations:read');
    expect(rolePermissions.airline_ops).toContain('operations:read');
    expect(rolePermissions.airport_ops).toContain('operations:read');
    expect(rolePermissions.passenger).not.toContain('operations:read');
  });
  it('grants boarding control only to operational roles', () => {
    for (const role of ['org_admin', 'airline_ops', 'airport_ops'] as const) expect(rolePermissions[role]).toContain('boarding:manage');
    expect(rolePermissions.passenger).not.toContain('boarding:manage');
  });

  it('grants notification access to operational roles but not passengers', () => {
    for (const role of ['org_admin', 'airline_ops', 'airport_ops'] as const) {
      expect(rolePermissions[role]).toContain('notifications:read');
      expect(rolePermissions[role]).toContain('notifications:manage');
    }
    expect(rolePermissions.passenger).not.toContain('notifications:read');
    expect(rolePermissions.passenger).not.toContain('notifications:manage');
  });
});
