import { Schema, model } from 'mongoose';
import { groundTaskStatuses, turnaroundStatuses } from './ground-operations.model.js';

const groundEventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  turnaroundId: { type: Schema.Types.ObjectId, ref: 'GroundTurnaround', required: true, immutable: true },
  taskId: { type: Schema.Types.ObjectId, ref: 'GroundTask', immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  eventType: { type: String, enum: ['turnaround_created', 'turnaround_status_changed', 'task_created', 'task_status_changed'], required: true, immutable: true },
  previousStatus: { type: String, enum: [...turnaroundStatuses, ...groundTaskStatuses] },
  nextStatus: { type: String, enum: [...turnaroundStatuses, ...groundTaskStatuses] },
  details: { type: Schema.Types.Mixed, default: {} },
  note: { type: String, trim: true, maxlength: 1000 },
  occurredAt: { type: Date, required: true, default: Date.now, immutable: true },
}, { versionKey: false, strict: 'throw' });
groundEventSchema.index({ organizationId: 1, turnaroundId: 1, occurredAt: 1 });
groundEventSchema.index({ organizationId: 1, taskId: 1, occurredAt: 1 });
groundEventSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete'], function rejectMutation() {
  throw new Error('Ground operations events are append-only.');
});

export const GroundEvent = model('GroundEvent', groundEventSchema);
