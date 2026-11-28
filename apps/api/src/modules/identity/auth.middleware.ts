import type { RequestHandler } from 'express';
import { jwtVerify } from 'jose';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { Organization } from './organization.model.js';
import { OrganizationMembership } from './organization-membership.model.js';
import { RefreshSession } from './refresh-session.model.js';
import { User } from './user.model.js';
import { rolePermissions, type Permission } from './identity.types.js';

const accessKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
function unauthorized(response: Parameters<RequestHandler>[1], message = 'Authentication is required.') {
  response.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message } });
}
export const authenticate: RequestHandler = async (request, response, next) => {
  const authorization = request.header('authorization');
  if (!authorization?.startsWith('Bearer ')) { unauthorized(response); return; }
  try {
    const { payload } = await jwtVerify(authorization.slice(7), accessKey, { algorithms: ['HS256'] });
    const userId = payload.sub;
    const sessionId = payload.sid;
    if (!userId || typeof sessionId !== 'string' || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(sessionId)) {
      unauthorized(response, 'The access token is invalid or expired.'); return;
    }
    const session = await RefreshSession.findOne({ _id: sessionId, userId, revokedAt: null, expiresAt: { $gt: new Date() } }).select('_id');
    const user = session ? await User.findOne({ _id: userId, status: 'active' }).select('_id') : null;
    if (!session || !user) { unauthorized(response, 'The session is no longer active.'); return; }
    request.auth = { userId, sessionId };
    next();
  } catch {
    unauthorized(response, 'The access token is invalid or expired.');
  }
};
export const requireOrganizationMembership: RequestHandler = async (request, response, next) => {
  const organizationId = request.params.organizationId;
  if (!request.auth || typeof organizationId !== 'string' || !mongoose.isValidObjectId(organizationId)) {
    response.status(400).json({ success: false, error: { code: 'INVALID_ORGANIZATION', message: 'A valid organization ID is required.' } }); return;
  }
  try {
    const membership = await OrganizationMembership.findOne({
      organizationId, userId: request.auth.userId, status: 'active',
    });
    const organization = membership ? await Organization.findOne({ _id: organizationId, status: 'active' }).select('_id') : null;
    if (!membership || !organization) {
      response.status(404).json({ success: false, error: { code: 'ORGANIZATION_NOT_FOUND', message: 'Organization was not found for this account.' } }); return;
    }
    request.tenant = {
      organizationId, userId: request.auth.userId, role: membership.role,
      permissions: rolePermissions[membership.role],
    };
    next();
  } catch (error) { next(error); }
};
export const requireTenantContext: RequestHandler = async (request, response, next) => {
  const organizationId = request.header('x-organization-id');
  if (!request.auth || !organizationId || !mongoose.isValidObjectId(organizationId)) {
    response.status(400).json({ success: false, error: { code: 'ORGANIZATION_CONTEXT_REQUIRED', message: 'A valid X-Organization-Id membership context is required.' } }); return;
  }
  request.params.organizationId = organizationId;
  await requireOrganizationMembership(request, response, next);
};
export function requirePermission(permission: Permission): RequestHandler {
  return (request, response, next) => {
    if (!request.tenant?.permissions.includes(permission)) {
      response.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Your organization role does not grant this permission.' } }); return;
    }
    next();
  };
}
