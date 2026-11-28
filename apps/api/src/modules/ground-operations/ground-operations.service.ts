import mongoose from 'mongoose';
import { FlightOperation } from '../flight-operations/flight-operation.model.js';
import { OrganizationMembership } from '../identity/organization-membership.model.js';
import { GroundEvent } from './ground-event.model.js';
import { GroundTask, GroundTurnaround } from './ground-operations.model.js';
import { isAllowedGroundTaskTransition, isAllowedTurnaroundTransition, summarizeGroundReadiness } from './ground-operations.rules.js';

export class GroundOperationsConflictError extends Error {
  constructor(message: string) { super(message); this.name = 'GroundOperationsConflictError'; }
}

export async function createTurnaround(input: {
  organizationId: string; userId: string; operationId: string; plannedStartAt: Date; plannedEndAt: Date;
  stand?: string; operationalNote?: string;
}) {
  const session = await mongoose.startSession();
  try {
    let created: unknown = null;
    await session.withTransaction(async () => {
      const operation = await FlightOperation.findOne({
        _id: input.operationId, organizationId: input.organizationId, status: { $ne: 'cancelled' },
      }).session(session);
      if (!operation) throw new GroundOperationsConflictError('A non-cancelled flight operation in this organization is required.');
      const [turnaround] = await GroundTurnaround.create([{
        organizationId: input.organizationId, operationId: operation._id, flightId: operation.flightId,
        plannedStartAt: input.plannedStartAt, plannedEndAt: input.plannedEndAt, stand: input.stand,
        operationalNote: input.operationalNote, status: 'planned', createdBy: input.userId, updatedBy: input.userId,
      }], { session });
      if (!turnaround) throw new Error('Turnaround creation did not return a document.');
      await GroundEvent.create([{
        organizationId: input.organizationId, turnaroundId: turnaround._id, operationId: operation._id,
        actorUserId: input.userId, eventType: 'turnaround_created', nextStatus: 'planned',
        details: { plannedStartAt: input.plannedStartAt, plannedEndAt: input.plannedEndAt, stand: input.stand },
      }], { session });
      created = turnaround.toObject();
    });
    return created;
  } finally { await session.endSession(); }
}

export async function listTurnarounds(input: {
  organizationId: string; status?: string; page: number; limit: number;
}) {
  const filter: Record<string, unknown> = { organizationId: input.organizationId };
  if (input.status) filter.status = input.status;
  const skip = (input.page - 1) * input.limit;
  const [items, total] = await Promise.all([
    GroundTurnaround.find(filter).sort({ plannedStartAt: 1 }).skip(skip).limit(input.limit)
      .populate({ path: 'operationId', select: 'status terminal gate estimatedDepartureAt actualArrivalAt' })
      .populate({ path: 'flightId', select: 'flightNumber' }).lean(),
    GroundTurnaround.countDocuments(filter),
  ]);
  return { items, pagination: { page: input.page, limit: input.limit, total, totalPages: Math.ceil(total / input.limit) } };
}

export async function getTurnaround(organizationId: string, turnaroundId: string) {
  return GroundTurnaround.findOne({ _id: turnaroundId, organizationId })
    .populate({ path: 'operationId', select: 'status terminal gate estimatedDepartureAt actualArrivalAt' })
    .populate({ path: 'flightId', select: 'flightNumber' }).lean();
}

export async function createGroundTask(input: {
  organizationId: string; userId: string; turnaroundId: string; category: string; title: string;
  description?: string; priority: string; assignedTeam?: string; assignedToUserId?: string; dueAt?: Date;
}) {
  const session = await mongoose.startSession();
  try {
    let created: unknown = null;
    await session.withTransaction(async () => {
      const turnaround = await GroundTurnaround.findOne({
        _id: input.turnaroundId, organizationId: input.organizationId,
        status: { $nin: ['completed', 'cancelled'] },
      }).session(session);
      if (!turnaround) throw new GroundOperationsConflictError('An active turnaround in this organization is required.');
      if (input.dueAt && (input.dueAt < turnaround.plannedStartAt || input.dueAt > turnaround.plannedEndAt)) {
        throw new GroundOperationsConflictError('Task due time must fall within the planned turnaround window.');
      }
      if (input.assignedToUserId) {
        const membership = await OrganizationMembership.findOne({
          organizationId: input.organizationId, userId: input.assignedToUserId, status: 'active',
        }).session(session).select('_id');
        if (!membership) throw new GroundOperationsConflictError('The assigned user must be an active member of this organization.');
      }
      const initialStatus = input.assignedTeam || input.assignedToUserId ? 'assigned' : 'pending';
      const [task] = await GroundTask.create([{
        organizationId: input.organizationId, turnaroundId: turnaround._id, operationId: turnaround.operationId,
        category: input.category, title: input.title, description: input.description, priority: input.priority,
        assignedTeam: input.assignedTeam, assignedToUserId: input.assignedToUserId,
        dueAt: input.dueAt, status: initialStatus, createdBy: input.userId, updatedBy: input.userId,
      }], { session });
      if (!task) throw new Error('Ground task creation did not return a document.');
      await GroundEvent.create([{
        organizationId: input.organizationId, turnaroundId: turnaround._id, taskId: task._id,
        operationId: turnaround.operationId, actorUserId: input.userId,
        eventType: 'task_created', nextStatus: initialStatus,
        details: { category: input.category, priority: input.priority, assignedTeam: input.assignedTeam },
      }], { session });
      created = task.toObject();
    });
    return created;
  } finally { await session.endSession(); }
}

export async function listGroundTasks(input: {
  organizationId: string; turnaroundId: string; status?: string; category?: string; priority?: string;
  page: number; limit: number;
}) {
  const filter: Record<string, unknown> = { organizationId: input.organizationId, turnaroundId: input.turnaroundId };
  if (input.status) filter.status = input.status;
  if (input.category) filter.category = input.category;
  if (input.priority) filter.priority = input.priority;
  const skip = (input.page - 1) * input.limit;
  const [items, total] = await Promise.all([
    GroundTask.find(filter).sort({ priority: -1, dueAt: 1, createdAt: 1 }).skip(skip).limit(input.limit).lean(),
    GroundTask.countDocuments(filter),
  ]);
  return { items, pagination: { page: input.page, limit: input.limit, total, totalPages: Math.ceil(total / input.limit) } };
}

export async function getGroundReadiness(organizationId: string, turnaroundId: string) {
  const turnaround = await GroundTurnaround.findOne({ _id: turnaroundId, organizationId }).select('_id status plannedStartAt plannedEndAt');
  if (!turnaround) return null;
  const tasks = await GroundTask.find({ organizationId, turnaroundId }).select('status priority').lean();
  return {
    turnaround: { id: turnaround._id, status: turnaround.status, plannedStartAt: turnaround.plannedStartAt, plannedEndAt: turnaround.plannedEndAt },
    ...summarizeGroundReadiness(tasks),
  };
}

export async function updateGroundTaskStatus(input: {
  organizationId: string; userId: string; taskId: string; status: string; blockedReason?: string; note?: string;
}) {
  const session = await mongoose.startSession();
  try {
    let updated: unknown = null;
    await session.withTransaction(async () => {
      const task = await GroundTask.findOne({ _id: input.taskId, organizationId: input.organizationId }).session(session);
      if (!task) return;
      const turnaround = await GroundTurnaround.findOne({
        _id: task.turnaroundId, organizationId: input.organizationId, status: { $nin: ['completed', 'cancelled'] },
      }).session(session);
      if (!turnaround) throw new GroundOperationsConflictError('Tasks cannot be changed after their turnaround is closed.');
      if (input.status === 'assigned' && !task.assignedTeam && !task.assignedToUserId) {
        throw new GroundOperationsConflictError('Assign a team or organization member before moving this task to assigned.');
      }
      if (!isAllowedGroundTaskTransition(task.status, input.status)) {
        throw new GroundOperationsConflictError(`Task transition from ${task.status} to ${input.status} is not allowed.`);
      }
      const previousStatus = task.status;
      task.status = input.status as typeof task.status;
      task.updatedBy = new mongoose.Types.ObjectId(input.userId);
      if (input.status === 'in_progress' && !task.startedAt) task.startedAt = new Date();
      if (input.status === 'completed') task.completedAt = new Date();
      if (input.status === 'blocked') task.blockedReason = input.blockedReason;
      else task.blockedReason = undefined;
      await task.save({ session });
      await GroundEvent.create([{
        organizationId: input.organizationId, turnaroundId: task.turnaroundId, taskId: task._id,
        operationId: task.operationId, actorUserId: input.userId, eventType: 'task_status_changed',
        previousStatus, nextStatus: input.status, note: input.note,
        details: { blockedReason: input.blockedReason },
      }], { session });
      updated = task.toObject();
    });
    return updated;
  } finally { await session.endSession(); }
}

export async function updateTurnaroundStatus(input: {
  organizationId: string; userId: string; turnaroundId: string; status: string; note?: string;
}) {
  const session = await mongoose.startSession();
  try {
    let updated: unknown = null;
    await session.withTransaction(async () => {
      const turnaround = await GroundTurnaround.findOne({
        _id: input.turnaroundId, organizationId: input.organizationId,
      }).session(session);
      if (!turnaround) return;
      if (!isAllowedTurnaroundTransition(turnaround.status, input.status)) {
        throw new GroundOperationsConflictError(`Turnaround transition from ${turnaround.status} to ${input.status} is not allowed.`);
      }
      if (input.status === 'completed') {
        const tasks = await GroundTask.find({ organizationId: input.organizationId, turnaroundId: turnaround._id })
          .select('status').session(session).lean();
        if (tasks.length === 0 || tasks.some((task) => !['completed', 'cancelled'].includes(task.status))) {
          throw new GroundOperationsConflictError('A turnaround can be completed only after at least one task exists and every task is completed or cancelled.');
        }
      }
      const previousStatus = turnaround.status;
      const now = new Date();
      turnaround.status = input.status as typeof turnaround.status;
      turnaround.updatedBy = new mongoose.Types.ObjectId(input.userId);
      if (input.status === 'in_progress' && !turnaround.actualStartAt) turnaround.actualStartAt = now;
      if (input.status === 'completed') turnaround.actualEndAt = now;
      await turnaround.save({ session });
      await GroundEvent.create([{
        organizationId: input.organizationId, turnaroundId: turnaround._id,
        operationId: turnaround.operationId, actorUserId: input.userId,
        eventType: 'turnaround_status_changed', previousStatus, nextStatus: input.status, note: input.note,
      }], { session });
      updated = turnaround.toObject();
    });
    return updated;
  } finally { await session.endSession(); }
}

export async function getGroundEvents(organizationId: string, turnaroundId: string) {
  const turnaround = await GroundTurnaround.findOne({ _id: turnaroundId, organizationId }).select('_id');
  if (!turnaround) return null;
  return GroundEvent.find({ organizationId, turnaroundId }).sort({ occurredAt: 1 }).lean();
}
