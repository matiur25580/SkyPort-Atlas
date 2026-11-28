import { Router } from 'express';
import { AuditEvent, Membership, Organization, User } from './identity.models.js';
import { authenticate, requireOrganization, requirePermission } from './identity.middleware.js';
import { createOrganization, login, register, revokeRefreshToken, rotateRefreshToken, selectOrganization } from './identity.service.js';
import { createOrganizationSchema, loginSchema, refreshSchema, registerSchema, selectOrganizationSchema } from './identity.validation.js';
import { refreshTokenMaxAge } from './identity.security.js';

export const identityRouter = Router();
const cookieName = 'skyport_refresh';
function cookieOptions() { return `; HttpOnly; Path=/api/v1/auth; SameSite=Strict; Max-Age=${Math.floor(refreshTokenMaxAge() / 1000)}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`; }
function setRefreshCookie(response: import('express').Response, token: string) { response.setHeader('Set-Cookie', `${cookieName}=${encodeURIComponent(token)}${cookieOptions()}`); }
function clearRefreshCookie(response: import('express').Response) { response.setHeader('Set-Cookie', `${cookieName}=; HttpOnly; Path=/api/v1/auth; SameSite=Strict; Max-Age=0${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`); }
function readRefreshCookie(request: import('express').Request): string | null {
  const value = request.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  return value ? decodeURIComponent(value) : null;
}
function meta(request: import('express').Request) { return { ip: request.ip, userAgent: request.header('user-agent') }; }
function invalid(response: import('express').Response, details: unknown) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'The request payload is invalid.', details } }); }

identityRouter.post('/register', async (request, response, next) => {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) { invalid(response, parsed.error.flatten()); return; }
  try {
    const result = await register(parsed.data, meta(request));
    setRefreshCookie(response, result.refreshToken);
    response.status(201).json({ success: true, data: { user: result.user, organization: result.organization, accessToken: result.accessToken, tokenType: result.tokenType, expiresIn: result.expiresIn } });
  } catch (error) { next(error); }
});
identityRouter.post('/login', async (request, response, next) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) { invalid(response, parsed.error.flatten()); return; }
  try {
    const result = await login(parsed.data, meta(request));
    if (!result) { response.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } }); return; }
    setRefreshCookie(response, result.refreshToken);
    response.json({ success: true, data: { user: result.user, organizations: result.organizations, selectedOrganizationId: result.selectedOrganizationId, accessToken: result.accessToken, tokenType: result.tokenType, expiresIn: result.expiresIn } });
  } catch (error) { next(error); }
});
identityRouter.post('/refresh', async (request, response, next) => {
  const parsed = refreshSchema.safeParse(request.body ?? {});
  if (!parsed.success) { invalid(response, parsed.error.flatten()); return; }
  const token = readRefreshCookie(request);
  if (!token) { response.status(401).json({ success: false, error: { code: 'REFRESH_TOKEN_MISSING', message: 'A refresh session is required.' } }); return; }
  try {
    const result = await rotateRefreshToken(token, parsed.data.organizationId, meta(request));
    if (!result) { clearRefreshCookie(response); response.status(401).json({ success: false, error: { code: 'REFRESH_TOKEN_INVALID', message: 'The refresh session is invalid or expired.' } }); return; }
    setRefreshCookie(response, result.refreshToken);
    response.json({ success: true, data: { accessToken: result.accessToken, tokenType: result.tokenType, expiresIn: result.expiresIn } });
  } catch (error) { next(error); }
});
identityRouter.post('/logout', async (request, response, next) => {
  const token = readRefreshCookie(request);
  try { if (token) await revokeRefreshToken(token); clearRefreshCookie(response); response.status(204).send(); } catch (error) { next(error); }
});
identityRouter.use(authenticate);
identityRouter.get('/me', async (request, response, next) => {
  try {
    const user = await User.findById(request.auth!.userId).select('_id email displayName status lastLoginAt').lean();
    const memberships = await Membership.find({ userId: request.auth!.userId, status: 'active' }).populate('organizationId', 'name slug status').lean();
    response.json({ success: true, data: { user, organizations: memberships.filter(m => m.organizationId && typeof m.organizationId === 'object' && 'status' in m.organizationId && m.organizationId.status === 'active').map(m => ({ organization: m.organizationId, role: m.role })), activeOrganizationId: request.auth!.organizationId ?? null } });
  } catch (error) { next(error); }
});
identityRouter.post('/select-organization', async (request, response, next) => {
  const parsed = selectOrganizationSchema.safeParse(request.body);
  if (!parsed.success) { invalid(response, parsed.error.flatten()); return; }
  try {
    const result = await selectOrganization(request.auth!.userId, parsed.data.organizationId);
    if (!result) { response.status(403).json({ success: false, error: { code: 'ORGANIZATION_ACCESS_DENIED', message: 'No active membership exists for this organization.' } }); return; }
    response.json({ success: true, data: result });
  } catch (error) { next(error); }
});
identityRouter.post('/organizations', async (request, response, next) => {
  const parsed = createOrganizationSchema.safeParse(request.body);
  if (!parsed.success) { invalid(response, parsed.error.flatten()); return; }
  try { response.status(201).json({ success: true, data: { organization: await createOrganization(request.auth!.userId, parsed.data.name, parsed.data.slug) } }); } catch (error) { next(error); }
});
identityRouter.get('/organization', requireOrganization, requirePermission('organization:read'), async (request, response, next) => {
  try {
    const organization = await Organization.findById(request.auth!.organizationId).select('_id name slug status createdAt').lean();
    if (!organization) { response.status(404).json({ success: false, error: { code: 'ORGANIZATION_NOT_FOUND', message: 'Organization was not found.' } }); return; }
    response.json({ success: true, data: { organization, role: request.auth!.role } });
  } catch (error) { next(error); }
});
identityRouter.get('/members', requireOrganization, requirePermission('members:read'), async (request, response, next) => {
  try {
    const members = await Membership.find({ organizationId: request.auth!.organizationId, status: 'active' }).populate('userId', 'email displayName status').lean();
    response.json({ success: true, data: members.map(item => ({ user: item.userId, role: item.role, joinedAt: item.createdAt })) });
  } catch (error) { next(error); }
});
identityRouter.get('/audit-events', requireOrganization, requirePermission('audit:read'), async (request, response, next) => {
  try {
    const events = await AuditEvent.find({ organizationId: request.auth!.organizationId }).sort({ createdAt: -1 }).limit(100).lean();
    response.json({ success: true, data: events });
  } catch (error) { next(error); }
});
