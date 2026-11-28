import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { AuditLog } from './audit-log.model.js';
import { Organization } from './organization.model.js';
import { OrganizationMembership } from './organization-membership.model.js';
import { RefreshSession } from './refresh-session.model.js';
import { User } from './user.model.js';

const accessKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const refreshDays = env.REFRESH_TOKEN_TTL_DAYS;

type RequestMeta = { ip?: string; userAgent?: string };
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
async function signAccessToken(userId: string, sessionId: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(userId)
    .setIssuedAt(now)
    .setExpirationTime(now + env.ACCESS_TOKEN_TTL_SECONDS)
    .sign(accessKey);
}
async function issueSession(userId: string, familyId: string, meta: RequestMeta) {
  const refreshToken = randomBytes(48).toString('base64url');
  const expiresAt = new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000);
  const session = await RefreshSession.create({
    userId, tokenHash: hashToken(refreshToken), familyId, expiresAt,
    userAgent: meta.userAgent?.slice(0, 300), ipAddress: meta.ip?.slice(0, 80),
  });
  return { accessToken: await signAccessToken(userId, session.id), refreshToken, sessionId: session.id, refreshExpiresAt: expiresAt };
}
export async function recordAudit(action: string, meta: RequestMeta, actorUserId?: string, organizationId?: string, targetType?: string, targetId?: string): Promise<void> {
  await AuditLog.create({
    action, actorUserId, organizationId, targetType, targetId,
    ipAddress: meta.ip?.slice(0, 80), userAgent: meta.userAgent?.slice(0, 300),
  });
}
export async function registerAccount(input: { email: string; password: string; displayName: string; organizationName: string }, meta: RequestMeta) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ email: input.email, passwordHash, displayName: input.displayName });
  let organizationId: string | undefined;
  try {
    const slugBase = input.organizationName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'organization';
    const organization = await Organization.create({
      name: input.organizationName, slug: `${slugBase}-${randomBytes(3).toString('hex')}`, createdByUserId: user._id,
    });
    organizationId = organization.id;
    await OrganizationMembership.create({ organizationId: organization._id, userId: user._id, role: 'org_admin', addedByUserId: user._id });
    await recordAudit('identity.account_registered', meta, user.id, organization.id, 'Organization', organization.id);
    const session = await issueSession(user.id, randomBytes(24).toString('hex'), meta);
    return { user: { id: user.id, email: user.email, displayName: user.displayName }, organization: { id: organization.id, name: organization.name, slug: organization.slug }, ...session };
  } catch (error) {
    if (organizationId) {
      await OrganizationMembership.deleteMany({ organizationId }).catch(() => undefined);
      await Organization.deleteOne({ _id: organizationId }).catch(() => undefined);
    }
    await User.deleteOne({ _id: user._id }).catch(() => undefined);
    throw error;
  }
}
export async function loginAccount(input: { email: string; password: string }, meta: RequestMeta) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user || user.status !== 'active' || !(await bcrypt.compare(input.password, user.passwordHash))) return null;
  user.lastLoginAt = new Date();
  await user.save();
  const session = await issueSession(user.id, randomBytes(24).toString('hex'), meta);
  await recordAudit('identity.login_succeeded', meta, user.id);
  return { user: { id: user.id, email: user.email, displayName: user.displayName }, ...session };
}
export async function rotateRefreshToken(token: string, meta: RequestMeta) {
  const tokenHash = hashToken(token);
  const existing = await RefreshSession.findOne({ tokenHash }).select('+tokenHash');
  if (!existing) return null;
  if (existing.revokedAt) {
    await RefreshSession.updateMany({ familyId: existing.familyId, revokedAt: null }, { $set: { revokedAt: new Date() } });
    await recordAudit('identity.refresh_reuse_detected', meta, existing.userId.toString());
    return null;
  }
  const now = new Date();
  const consumed = await RefreshSession.findOneAndUpdate(
    { _id: existing._id, tokenHash, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { revokedAt: now } },
    { new: true },
  );
  if (!consumed) return null;
  const user = await User.findById(consumed.userId);
  if (!user || user.status !== 'active') {
    await RefreshSession.updateMany({ familyId: consumed.familyId, revokedAt: null }, { $set: { revokedAt: now } });
    return null;
  }
  const next = await issueSession(user.id, consumed.familyId, meta);
  await RefreshSession.updateOne({ _id: consumed._id }, { $set: { replacedBySessionId: new mongoose.Types.ObjectId(next.sessionId) } });
  await recordAudit('identity.refresh_rotated', meta, user.id);
  return { user: { id: user.id, email: user.email, displayName: user.displayName }, ...next };
}
export async function revokeSession(sessionId: string, userId: string, meta: RequestMeta): Promise<void> {
  const session = await RefreshSession.findOneAndUpdate(
    { _id: sessionId, userId, revokedAt: null }, { $set: { revokedAt: new Date() } }, { new: true },
  );
  if (session) await recordAudit('identity.logout', meta, userId);
}
export async function getUserOrganizations(userId: string) {
  const memberships = await OrganizationMembership.find({ userId, status: 'active' }).populate('organizationId', 'name slug status').lean();
  return memberships.map((membership) => {
    const organization = membership.organizationId as unknown as { _id: mongoose.Types.ObjectId; name: string; slug: string; status: string };
    return { organization: { id: organization._id.toString(), name: organization.name, slug: organization.slug, status: organization.status }, role: membership.role };
  });
}
