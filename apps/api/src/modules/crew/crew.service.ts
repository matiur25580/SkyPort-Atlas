import mongoose from 'mongoose';
import { FlightOperation } from '../flight-operations/flight-operation.model.js';
import { CrewAssignment, CrewMember } from './crew.model.js';
import { CrewEvent } from './crew-event.model.js';
import { hasCurrentQualification, hasDutyOverlap, requiredQualification } from './crew.rules.js';

export class CrewConflictError extends Error {
  constructor(message: string) { super(message); this.name = 'CrewConflictError'; }
}

export async function createCrewMember(input: {
  organizationId: string; userId: string; employeeCode: string; firstName: string; lastName: string;
  crewType: 'flight_deck' | 'cabin'; baseAirportId?: string;
  qualifications: Array<{ code: string; aircraftType?: string; issuedAt: Date; expiresAt?: Date }>;
}) {
  const session = await mongoose.startSession();
  try {
    let created: unknown = null;
    await session.withTransaction(async () => {
      const [member] = await CrewMember.create([{
        ...input, organizationId: input.organizationId, createdBy: input.userId, updatedBy: input.userId,
        qualifications: input.qualifications,
      }], { session });
      if (!member) throw new Error('Crew member creation did not return a document.');
      await CrewEvent.create([{
        organizationId: input.organizationId, crewMemberId: member._id, actorUserId: input.userId,
        eventType: 'crew_created', details: { employeeCode: member.employeeCode, crewType: member.crewType },
      }], { session });
      created = member.toObject();
    });
    return created;
  } finally { await session.endSession(); }
}

export async function listCrewMembers(organizationId: string, query: {
  status?: string; crewType?: string; search?: string; page: number; limit: number;
}) {
  const filter: Record<string, unknown> = { organizationId };
  if (query.status) filter.status = query.status;
  if (query.crewType) filter.crewType = query.crewType;
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { employeeCode: { $regex: escaped, $options: 'i' } },
      { firstName: { $regex: escaped, $options: 'i' } },
      { lastName: { $regex: escaped, $options: 'i' } },
    ];
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    CrewMember.find(filter).sort({ lastName: 1, firstName: 1 }).skip(skip).limit(query.limit).lean(),
    CrewMember.countDocuments(filter),
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}

export async function createCrewAssignment(input: {
  organizationId: string; userId: string; operationId: string; crewMemberId: string;
  role: 'captain' | 'first_officer' | 'cabin_crew'; dutyStartAt: Date; dutyEndAt: Date; note?: string;
}) {
  const session = await mongoose.startSession();
  try {
    let created: unknown = null;
    await session.withTransaction(async () => {
      const [operation, member] = await Promise.all([
        FlightOperation.findOne({ _id: input.operationId, organizationId: input.organizationId }).session(session),
        CrewMember.findOne({ _id: input.crewMemberId, organizationId: input.organizationId, status: 'active' }).session(session),
      ]);
      if (!operation) throw new CrewConflictError('The tenant flight operation was not found.');
      if (!member) throw new CrewConflictError('An active crew member in this organization is required.');
      if (['cancelled', 'landed'].includes(operation.status)) {
        throw new CrewConflictError('Crew cannot be assigned to a cancelled or completed operation.');
      }
      const expectedCrewType = input.role === 'cabin_crew' ? 'cabin' : 'flight_deck';
      if (member.crewType !== expectedCrewType) throw new CrewConflictError('Crew type does not match the requested assignment role.');
      const qualification = requiredQualification(input.role);
      if (!hasCurrentQualification(member.qualifications, qualification)) {
        throw new CrewConflictError(`A current ${qualification} qualification is required for this role.`);
      }
      const conflicts = await CrewAssignment.find({
        organizationId: input.organizationId, crewMemberId: member._id,
        status: { $in: ['assigned', 'confirmed'] },
        dutyStartAt: { $lt: input.dutyEndAt }, dutyEndAt: { $gt: input.dutyStartAt },
      }).session(session).select('_id dutyStartAt dutyEndAt');
      if (hasDutyOverlap(conflicts, input.dutyStartAt, input.dutyEndAt)) {
        throw new CrewConflictError('Crew member already has an overlapping duty assignment.');
      }
      const [assignment] = await CrewAssignment.create([{
        organizationId: input.organizationId, operationId: operation._id, crewMemberId: member._id,
        role: input.role, dutyStartAt: input.dutyStartAt, dutyEndAt: input.dutyEndAt,
        note: input.note, createdBy: input.userId, updatedBy: input.userId, status: 'assigned',
      }], { session });
      if (!assignment) throw new Error('Crew assignment creation did not return a document.');
      await CrewEvent.create([{
        organizationId: input.organizationId, crewMemberId: member._id, assignmentId: assignment._id,
        operationId: operation._id, actorUserId: input.userId, eventType: 'assignment_created',
        details: { role: input.role, dutyStartAt: input.dutyStartAt, dutyEndAt: input.dutyEndAt },
      }], { session });
      created = assignment.toObject();
    });
    return created;
  } finally { await session.endSession(); }
}

export async function listCrewAssignments(organizationId: string, operationId?: string) {
  const filter: Record<string, unknown> = { organizationId };
  if (operationId) filter.operationId = operationId;
  return CrewAssignment.find(filter).sort({ dutyStartAt: 1 })
    .populate({ path: 'crewMemberId', select: 'employeeCode firstName lastName crewType status qualifications' })
    .populate({ path: 'operationId', select: 'flightId status terminal gate' }).lean();
}

export async function updateCrewAssignmentStatus(input: {
  organizationId: string; userId: string; assignmentId: string; status: 'confirmed' | 'cancelled';
}) {
  const session = await mongoose.startSession();
  try {
    let updated: unknown = null;
    await session.withTransaction(async () => {
      const assignment = await CrewAssignment.findOne({
        _id: input.assignmentId, organizationId: input.organizationId,
      }).session(session);
      if (!assignment) return;
      if (assignment.status === 'released' || assignment.status === 'cancelled') {
        throw new CrewConflictError('A terminal crew assignment cannot be changed.');
      }
      if (input.status === 'confirmed' && assignment.status !== 'assigned') {
        throw new CrewConflictError('Only assigned crew duties can be confirmed.');
      }
      if (input.status === 'cancelled' && assignment.status !== 'assigned' && assignment.status !== 'confirmed') {
        throw new CrewConflictError('Only active assignments can be cancelled.');
      }
      assignment.status = input.status;
      assignment.updatedBy = new mongoose.Types.ObjectId(input.userId);
      await assignment.save({ session });
      await CrewEvent.create([{
        organizationId: input.organizationId, crewMemberId: assignment.crewMemberId,
        assignmentId: assignment._id, operationId: assignment.operationId,
        actorUserId: input.userId,
        eventType: input.status === 'confirmed' ? 'assignment_confirmed' : 'assignment_cancelled',
        details: { previousStatus: input.status === 'confirmed' ? 'assigned' : 'active', nextStatus: input.status },
      }], { session });
      updated = assignment.toObject();
    });
    return updated;
  } finally { await session.endSession(); }
}

export async function getCrewEvents(organizationId: string, crewMemberId: string) {
  return CrewEvent.find({ organizationId, crewMemberId }).sort({ occurredAt: 1 }).lean();
}
