import { z } from 'zod';
import { crewQualificationCodes, crewRoles, crewStatuses } from './crew.model.js';

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
const date = z.coerce.date();

const qualificationSchema = z.object({
  code: z.enum(crewQualificationCodes),
  aircraftType: z.string().trim().min(1).max(40).optional(),
  issuedAt: date,
  expiresAt: date.optional(),
}).strict().refine((value) => !value.expiresAt || value.expiresAt > value.issuedAt, {
  message: 'Qualification expiry must be after its issue date.',
  path: ['expiresAt'],
});

export const createCrewMemberSchema = z.object({
  employeeCode: z.string().trim().min(2).max(32).regex(/^[A-Za-z0-9-]+$/),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  crewType: z.enum(['flight_deck', 'cabin']),
  baseAirportId: objectId.optional(),
  qualifications: z.array(qualificationSchema).max(20).default([]),
}).strict();

export const crewListQuerySchema = z.object({
  status: z.enum(crewStatuses).optional(),
  crewType: z.enum(['flight_deck', 'cabin']).optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const crewIdSchema = objectId;

export const createAssignmentSchema = z.object({
  operationId: objectId,
  crewMemberId: objectId,
  role: z.enum(crewRoles),
  dutyStartAt: date,
  dutyEndAt: date,
  note: z.string().trim().max(500).optional(),
}).strict().refine((value) => value.dutyEndAt > value.dutyStartAt, {
  message: 'Duty end must be after duty start.',
  path: ['dutyEndAt'],
}).refine((value) => value.dutyEndAt.getTime() - value.dutyStartAt.getTime() <= 24 * 60 * 60 * 1000, {
  message: 'A single assignment duty window cannot exceed 24 hours.',
  path: ['dutyEndAt'],
});

export const assignmentIdSchema = objectId;
export const assignmentStatusSchema = z.object({ status: z.enum(['confirmed', 'cancelled']) });
