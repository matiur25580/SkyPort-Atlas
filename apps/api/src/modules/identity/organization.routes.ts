import { Router } from 'express';
import { authenticate, requireOrganizationMembership, requirePermission } from './auth.middleware.js';
import { recordAudit } from './identity.service.js';
import { OrganizationMembership } from './organization-membership.model.js';
import { User } from './user.model.js';
import { addMemberSchema } from './identity.validation.js';

export const organizationRouter = Router();
organizationRouter.use(authenticate);
organizationRouter.get('/:organizationId/members', requireOrganizationMembership, requirePermission('members:read'), async (request, response, next) => {
  try {
    const memberships = await OrganizationMembership.find({ organizationId: request.tenant!.organizationId, status: 'active' })
      .populate('userId', 'email displayName status').sort({ createdAt: 1 }).lean();
    response.json({ success: true, data: memberships.map((membership) => {
      const user = membership.userId as unknown as { _id: { toString(): string }; email: string; displayName: string; status: string };
      return { membershipId: membership._id.toString(), user: { id: user._id.toString(), email: user.email, displayName: user.displayName, status: user.status }, role: membership.role, createdAt: membership.createdAt };
    }) });
  } catch (error) { next(error); }
});
organizationRouter.post('/:organizationId/members', requireOrganizationMembership, requirePermission('members:manage'), async (request, response, next) => {
  const parsed = addMemberSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Member details are invalid.', details: parsed.error.flatten() } }); return; }
  try {
    const user = await User.findOne({ email: parsed.data.email, status: 'active' }).select('_id email displayName');
    if (!user) { response.status(404).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'Create the account before adding it to this organization.' } }); return; }
    const membership = await OrganizationMembership.create({
      organizationId: request.tenant!.organizationId, userId: user._id,
      role: parsed.data.role, addedByUserId: request.auth!.userId,
    });
    await recordAudit('organization.member_added', { ip: request.ip, userAgent: request.header('user-agent') }, request.auth!.userId, request.tenant!.organizationId, 'OrganizationMembership', membership.id);
    response.status(201).json({ success: true, data: { membershipId: membership.id, user: { id: user.id, email: user.email, displayName: user.displayName }, role: membership.role } });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      response.status(409).json({ success: false, error: { code: 'MEMBERSHIP_ALREADY_EXISTS', message: 'This account is already a member of the organization.' } }); return;
    }
    next(error);
  }
});
