import { Schema, model } from 'mongoose';

const crewEventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  crewMemberId: { type: Schema.Types.ObjectId, ref: 'CrewMember', immutable: true },
  assignmentId: { type: Schema.Types.ObjectId, ref: 'CrewAssignment', immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', immutable: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  eventType: { type: String, enum: ['crew_created', 'assignment_created', 'assignment_confirmed', 'assignment_cancelled'], required: true, immutable: true },
  details: { type: Schema.Types.Mixed, default: {} },
  occurredAt: { type: Date, required: true, default: Date.now, immutable: true },
}, { versionKey: false, strict: 'throw' });

crewEventSchema.index({ organizationId: 1, crewMemberId: 1, occurredAt: 1 });
crewEventSchema.index({ organizationId: 1, assignmentId: 1, occurredAt: 1 });
crewEventSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete'], function rejectMutation() {
  throw new Error('Crew audit events are append-only.');
});

export const CrewEvent = model('CrewEvent', crewEventSchema);
