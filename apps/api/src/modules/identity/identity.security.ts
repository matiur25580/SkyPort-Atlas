import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { scrypt as scryptCallback } from 'node:crypto';
import { env } from '../../config/env.js';

const scrypt = promisify(scryptCallback);
const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function secret(): string {
  if (!env.ACCESS_TOKEN_SECRET) throw new Error('ACCESS_TOKEN_SECRET must be configured before issuing tokens.');
  return env.ACCESS_TOKEN_SECRET;
}
function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString('base64url');
}
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `scrypt$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}
export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [scheme, saltText, hashText] = encoded.split('$');
  if (scheme !== 'scrypt' || !saltText || !hashText) return false;
  const expected = Buffer.from(hashText, 'base64url');
  const actual = await scrypt(password, Buffer.from(saltText, 'base64url'), expected.length) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export function createAccessToken(userId: string, organizationId?: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64url(JSON.stringify({ sub: userId, ...(organizationId ? { org: organizationId } : {}), iat: now, exp: now + ACCESS_TTL_SECONDS, iss: 'skyport-atlas' }));
  const input = `${header}.${payload}`;
  return `${input}.${createHmac('sha256', secret()).update(input).digest('base64url')}`;
}
export function verifyAccessToken(token: string): { userId: string; organizationId?: string } | null {
  try {
    const [header, payload, signature] = token.split('.');
    if (!header || !payload || !signature) return null;
    const input = `${header}.${payload}`;
    const expected = createHmac('sha256', secret()).update(input).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub?: string; org?: string; exp?: number; iss?: string };
    if (!decoded.sub || !decoded.exp || decoded.exp <= Math.floor(Date.now() / 1000) || decoded.iss !== 'skyport-atlas') return null;
    return { userId: decoded.sub, ...(decoded.org ? { organizationId: decoded.org } : {}) };
  } catch { return null; }
}
export function createRefreshToken(): string { return randomBytes(48).toString('base64url'); }
export function hashRefreshToken(token: string): string { return createHash('sha256').update(token).digest('hex'); }
export function refreshExpiry(): Date { return new Date(Date.now() + REFRESH_TTL_MS); }
export function accessTokenMaxAge(): number { return ACCESS_TTL_SECONDS * 1000; }
export function refreshTokenMaxAge(): number { return REFRESH_TTL_MS; }
