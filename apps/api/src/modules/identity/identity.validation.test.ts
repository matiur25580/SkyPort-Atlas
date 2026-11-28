import { describe, expect, it } from 'vitest';
import { addMemberSchema, loginSchema, organizationIdSchema, registerSchema } from './identity.validation.js';

describe('identity request validation', () => {
  it('normalizes email addresses and enforces a strong registration password', () => {
    const parsed = registerSchema.parse({ email: ' PILOT@EXAMPLE.COM ', password: 'correct-horse-battery-staple', displayName: 'Aviation Admin', organizationName: 'Northstar Air' });
    expect(parsed.email).toBe('pilot@example.com');
    expect(registerSchema.safeParse({ ...parsed, password: 'short' }).success).toBe(false);
  });
  it('rejects malformed login details and organization identifiers', () => {
    expect(loginSchema.safeParse({ email: 'not-an-email', password: 'x' }).success).toBe(false);
    expect(organizationIdSchema.safeParse('507f1f77bcf86cd799439011').success).toBe(true);
    expect(organizationIdSchema.safeParse('org-123').success).toBe(false);
  });
  it('does not allow an organization admin role to be assigned through member management', () => {
    expect(addMemberSchema.safeParse({ email: 'ops@example.com', role: 'airport_ops' }).success).toBe(true);
    expect(addMemberSchema.safeParse({ email: 'ops@example.com', role: 'org_admin' }).success).toBe(false);
  });
});
