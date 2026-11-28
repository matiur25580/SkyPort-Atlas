import { describe, expect, it } from 'vitest';
import { createAccessToken, hashPassword, verifyAccessToken, verifyPassword, createRefreshToken, hashRefreshToken } from './identity.security.js';

describe('identity security primitives', () => {
  it('hashes passwords and verifies only the matching password', async () => {
    const encoded = await hashPassword('SecureSkyPort#2026');
    expect(encoded.startsWith('scrypt$')).toBe(true);
    await expect(verifyPassword('SecureSkyPort#2026', encoded)).resolves.toBe(true);
    await expect(verifyPassword('wrong-password', encoded)).resolves.toBe(false);
  });
  it('signs short-lived access tokens with optional organization context', () => {
    const token = createAccessToken('507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012');
    expect(verifyAccessToken(token)).toEqual({ userId: '507f1f77bcf86cd799439011', organizationId: '507f1f77bcf86cd799439012' });
    expect(verifyAccessToken(token + 'tampered')).toBeNull();
  });
  it('creates high-entropy refresh tokens and stores only their digest', () => {
    const token = createRefreshToken();
    expect(token.length).toBeGreaterThan(50);
    expect(hashRefreshToken(token)).not.toBe(token);
    expect(hashRefreshToken(token)).toBe(hashRefreshToken(token));
  });
});
