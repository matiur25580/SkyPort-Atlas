import { z } from 'zod';
import { organizationRoles } from './identity.types.js';

export const registerSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(2).max(120),
  organizationName: z.string().trim().min(2).max(160),
});
export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});
export const refreshSchema = z.object({ refreshToken: z.string().min(32).max(200).optional() });
export const organizationIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'A valid organization ID is required.');
export const addMemberSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  role: z.enum(organizationRoles).refine((role) => role !== 'org_admin', 'Organization administrator assignment is restricted.'),
});
