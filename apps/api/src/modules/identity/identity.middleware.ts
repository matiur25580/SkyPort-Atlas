import type { NextFunction, Request, Response } from 'express';
import { Membership, Organization, User } from './identity.models.js';
import { verifyAccessToken } from './identity.security.js';
import { hasPermission, type Permission, type OrganizationRole } from './identity.permissions.js';

declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string; organizationId?: string; role?: OrganizationRole; requestId?: string };
    }
  }
}
export async function authenticate(request: Request, response: Response, next: NextFunction): Promise<void> {
  const header = request.header('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
  const claims = token ? verifyAccessToken(token) : null;
  if (!claims) { response.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'A valid access token is required.' } }); return; }
  try {
    const user = await User.findOne({ _id: claims.userId, status: 'active' }).select('_id').lean();
    if (!user) { response.status(401).json({ success: false, error: { code: 'ACCOUNT_UNAVAILABLE', message: 'The account is unavailable.' } }); return; }
    const auth: NonNullable<Request['auth']> = { userId: claims.userId };
    if (claims.organizationId) {
      const membership = await Membership.findOne({ userId: claims.userId, organizationId: claims.organizationId, status: 'active' }).lean();
      const organization = membership ? await Organization.findOne({ _id: claims.organizationId, status: 'active' }).select('_id').lean() : null;
      if (!membership || !organization) { response.status(403).json({ success: false, error: { code: 'ORGANIZATION_ACCESS_DENIED', message: 'Active organization membership is required.' } }); return; }
      auth.organizationId = claims.organizationId;
      auth.role = membership.role as OrganizationRole;
    }
    auth.requestId = request.header('x-request-id');
    request.auth = auth;
    next();
  } catch (error) { next(error); }
}
export function requireOrganization(request: Request, response: Response, next: NextFunction): void {
  if (!request.auth?.organizationId || !request.auth.role) { response.status(403).json({ success: false, error: { code: 'ORGANIZATION_CONTEXT_REQUIRED', message: 'Select an active organization first.' } }); return; }
  next();
}
export function requirePermission(permission: Permission) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (!request.auth?.role || !hasPermission(request.auth.role, permission)) {
      response.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Your organization role does not grant this permission.' } }); return;
    }
    next();
  };
}
