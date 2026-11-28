import { z } from 'zod';
import { groundTaskCategories, groundTaskPriorities, groundTaskStatuses, turnaroundStatuses } from './ground-operations.model.js';

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
const date = z.coerce.date();

export const createTurnaroundSchema = z.object({
  operationId: objectId,
  plannedStartAt: date,
  plannedEndAt: date,
  stand: z.string().trim().min(1).max(32).optional(),
  operationalNote: z.string().trim().max(1000).optional(),
}).strict().refine((value) => value.plannedEndAt > value.plannedStartAt, {
  message: 'Planned turnaround end must be after its start.',
  path: ['plannedEndAt'],
});

export const turnaroundListQuerySchema = z.object({
  status: z.enum(turnaroundStatuses).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const turnaroundIdSchema = objectId;
export const createGroundTaskSchema = z.object({
  category: z.enum(groundTaskCategories),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional(),
  priority: z.enum(groundTaskPriorities).default('normal'),
  assignedTeam: z.string().trim().min(2).max(100).optional(),
  assignedToUserId: objectId.optional(),
  dueAt: date.optional(),
}).strict().refine((value) => value.assignedTeam || value.assignedToUserId ? true : true);

export const groundTaskListQuerySchema = z.object({
  status: z.enum(groundTaskStatuses).optional(),
  category: z.enum(groundTaskCategories).optional(),
  priority: z.enum(groundTaskPriorities).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const groundTaskIdSchema = objectId;
export const updateTurnaroundStatusSchema = z.object({
  status: z.enum(['in_progress', 'disrupted', 'completed', 'cancelled']),
  note: z.string().trim().max(1000).optional(),
}).strict();
export const updateGroundTaskStatusSchema = z.object({
  status: z.enum(['assigned', 'in_progress', 'blocked', 'completed', 'cancelled']),
  blockedReason: z.string().trim().min(2).max(500).optional(),
  note: z.string().trim().max(1000).optional(),
}).strict().refine((value) => value.status !== 'blocked' || Boolean(value.blockedReason), {
  message: 'A reason is required when a task is blocked.',
  path: ['blockedReason'],
});
