import { Router, type Request } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../../config/env.js';
import { authenticate } from './auth.middleware.js';
import { getUserOrganizations, loginAccount, recordAudit, registerAccount, revokeSession, rotateRefreshToken } from './identity.service.js';
import { loginSchema, refreshSchema, registerSchema } from './identity.validation.js';
import { User } from './user.model.js';

export const authRouter = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-8', legacyHeaders: false });
authRouter.use(authLimiter);
function requestMeta(request: Request) {
  return { ip: request.ip, userAgent: request.header('user-agent') };
}
function setRefreshCookie(response: import('express').Response, token: string) {
  response.cookie('skyport_refresh', token, {
    httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/v1/auth',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}
function clearRefreshCookie(response: import('express').Response) {
  response.clearCookie('skyport_refresh', { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/v1/auth' });
}
function cookieValue(request: Request, name: string): string | undefined {
  const cookieHeader = request.header('cookie');
  const entry = cookieHeader?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  if (!entry) return undefined;
  try { return decodeURIComponent(entry.slice(name.length + 1)); } catch { return undefined; }
}
authRouter.post('/register', async (request, response, next) => {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Registration details are invalid.', details: parsed.error.flatten() } }); return; }
  try {
    const result = await registerAccount(parsed.data, requestMeta(request));
    setRefreshCookie(response, result.refreshToken);
    response.status(201).json({ success: true, data: { user: result.user, organization: result.organization, accessToken: result.accessToken, accessTokenExpiresIn: env.ACCESS_TOKEN_TTL_SECONDS } });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      response.status(409).json({ success: false, error: { code: 'EMAIL_ALREADY_REGISTERED', message: 'An account with this email already exists.' } }); return;
    }
    next(error);
  }
});
authRouter.post('/login', async (request, response, next) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Login details are invalid.' } }); return; }
  try {
    const result = await loginAccount(parsed.data, requestMeta(request));
    if (!result) { response.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } }); return; }
    setRefreshCookie(response, result.refreshToken);
    response.json({ success: true, data: { user: result.user, accessToken: result.accessToken, accessTokenExpiresIn: env.ACCESS_TOKEN_TTL_SECONDS } });
  } catch (error) { next(error); }
});
authRouter.post('/refresh', async (request, response, next) => {
  const parsed = refreshSchema.safeParse(request.body ?? {});
  if (!parsed.success) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Refresh request is invalid.' } }); return; }
  const token = parsed.data.refreshToken ?? cookieValue(request, 'skyport_refresh');
  if (!token) { response.status(401).json({ success: false, error: { code: 'REFRESH_TOKEN_REQUIRED', message: 'A refresh session is required.' } }); return; }
  try {
    const result = await rotateRefreshToken(token, requestMeta(request));
    if (!result) { clearRefreshCookie(response); response.status(401).json({ success: false, error: { code: 'REFRESH_SESSION_INVALID', message: 'The refresh session is invalid, expired, or revoked. Sign in again.' } }); return; }
    setRefreshCookie(response, result.refreshToken);
    response.json({ success: true, data: { user: result.user, accessToken: result.accessToken, accessTokenExpiresIn: env.ACCESS_TOKEN_TTL_SECONDS } });
  } catch (error) { next(error); }
});
authRouter.post('/logout', authenticate, async (request, response, next) => {
  try {
    await revokeSession(request.auth!.sessionId, request.auth!.userId, requestMeta(request));
    clearRefreshCookie(response);
    response.json({ success: true, data: { loggedOut: true } });
  } catch (error) { next(error); }
});
authRouter.get('/me', authenticate, async (request, response, next) => {
  try {
    const user = await User.findById(request.auth!.userId).select('email displayName status lastLoginAt');
    if (!user) { response.status(404).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'Account was not found.' } }); return; }
    response.json({ success: true, data: { user: { id: user.id, email: user.email, displayName: user.displayName, status: user.status, lastLoginAt: user.lastLoginAt }, organizations: await getUserOrganizations(user.id) } });
  } catch (error) { next(error); }
});
authRouter.get('/organizations', authenticate, async (request, response, next) => {
  try { response.json({ success: true, data: await getUserOrganizations(request.auth!.userId) }); }
  catch (error) { next(error); }
});
