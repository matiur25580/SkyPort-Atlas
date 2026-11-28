import { Schema, model } from 'mongoose';

export const turnaroundStatuses = ['planned', 'in_progress', 'disrupted', 'completed', 'cancelled'] as const;
export const groundTaskCategories = [
  'cleaning', 'catering', 'refuelling', 'baggage_handling', 'water_service',
  'waste_service', 'technical_inspection', 'pushback', 'boarding_support', 'other',
] as const;
export const groundTaskStatuses = ['pending', 'assigned', 'in_progress', 'blocked', 'completed', 'cancelled'] as const;
export const groundTaskPriorities = ['low', 'normal', 'high', 'urgent'] as const;

const turnaroundSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  flightId: { type: Schema.Types.ObjectId, ref: 'Flight', required: true, immutable: true },
  status: { type: String, enum: turnaroundStatuses, required: true, default: 'planned' },
  stand: { type: String, trim: true, maxlength: 32 },
  plannedStartAt: { type: Date, required: true },
  plannedEndAt: { type: Date, required: true },
  actualStartAt: { type: Date },
  actualEndAt: { type: Date },
  operationalNote: { type: String, trim: true, maxlength: 1000 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false, strict: 'throw' });
turnaroundSchema.index({ organizationId: 1, operationId: 1 }, { unique: true });
turnaroundSchema.index({ organizationId: 1, status: 1, plannedStartAt: 1 });

const groundTaskSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  turnaroundId: { type: Schema.Types.ObjectId, ref: 'GroundTurnaround', required: true, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  category: { type: String, enum: groundTaskCategories, required: true, immutable: true },
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1000 },
  status: { type: String, enum: groundTaskStatuses, required: true, default: 'pending' },
  priority: { type: String, enum: groundTaskPriorities, required: true, default: 'normal' },
  assignedTeam: { type: String, trim: true, maxlength: 100 },
  assignedToUserId: { type: Schema.Types.ObjectId, ref: 'User' },
  dueAt: { type: Date },
  startedAt: { type: Date },
  completedAt: { type: Date },
  blockedReason: { type: String, trim: true, maxlength: 500 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false, strict: 'throw' });
groundTaskSchema.index({ organizationId: 1, turnaroundId: 1, status: 1, priority: -1 });
groundTaskSchema.index({ organizationId: 1, assignedToUserId: 1, status: 1, dueAt: 1 });
groundTaskSchema.index({ organizationId: 1, operationId: 1, category: 1 });

export const GroundTurnaround = model('GroundTurnaround', turnaroundSchema);
export const GroundTask = model('GroundTask', groundTaskSchema);
