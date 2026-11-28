import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { Organization } from './organization.model.js';
import { OrganizationMembership } from './organization-membership.model.js';
import { RefreshSession } from './refresh-session.model.js';
import { User } from './user.model.js';

describe('identity persistence constraints', () => {
  const userId = new mongoose.Types.ObjectId();
  const organizationId = new mongoose.Types.ObjectId();
  it('requires normalized identity and organization fields', async () => {
    await expect(new User({ email: 'pilot@example.com', passwordHash: 'hash', displayName: 'Pilot' }).validate()).resolves.toBeUndefined();
    await expect(new Organization({ name: 'Northstar Air', slug: 'northstar-air', createdByUserId: userId }).validate()).resolves.toBeUndefined();
  });
  it('restricts membership roles to the declared organization role vocabulary', async () => {
    const membership = new OrganizationMembership({ organizationId, userId, role: 'airport_ops', addedByUserId: userId });
    await expect(membership.validate()).resolves.toBeUndefined();
    await expect(new OrganizationMembership({ organizationId, userId, role: 'superuser', addedByUserId: userId }).validate()).rejects.toHaveProperty('errors.role');
  });
  it('requires hashed refresh tokens and expiry metadata', async () => {
    await expect(new RefreshSession({ userId, tokenHash: 'a'.repeat(64), familyId: 'family-a', expiresAt: new Date(Date.now() + 60_000) }).validate()).resolves.toBeUndefined();
    await expect(new RefreshSession({ userId, familyId: 'family-a' }).validate()).rejects.toHaveProperty('errors.tokenHash');
  });
});
