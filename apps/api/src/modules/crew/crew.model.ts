import { Schema, model } from 'mongoose';

export const crewRoles = ['captain', 'first_officer', 'cabin_crew'] as const;
export const crewStatuses = ['active', 'inactive', 'suspended'] as const;
export const crewQualificationCodes = ['PILOT_LICENSE', 'CABIN_SAFETY', 'TYPE_RATING'] as const;
export const assignmentStatuses = ['assigned', 'confirmed', 'released', 'cancelled'] as const;

const qualificationSchema = new Schema({
  code: { type: String, enum: crewQualificationCodes, required: true },
  aircraftType: { type: String, trim: true, uppercase: true, maxlength: 40 },
  issuedAt: { type: Date, required: true },
  expiresAt: { type: Date },
  verifiedAt: { type: Date },
  verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { _id: false });

const crewMemberSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  employeeCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 32 },
  firstName: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
  lastName: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
  crewType: { type: String, enum: ['flight_deck', 'cabin'], required: true },
  status: { type: String, enum: crewStatuses, required: true, default: 'active' },
  baseAirportId: { type: Schema.Types.ObjectId, ref: 'Airport' },
  qualifications: { type: [qualificationSchema], default: [] },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false });

crewMemberSchema.index({ organizationId: 1, employeeCode: 1 }, { unique: true });
crewMemberSchema.index({ organizationId: 1, status: 1, lastName: 1, firstName: 1 });

const crewAssignmentSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  crewMemberId: { type: Schema.Types.ObjectId, ref: 'CrewMember', required: true, immutable: true },
  role: { type: String, enum: crewRoles, required: true, immutable: true },
  dutyStartAt: { type: Date, required: true, immutable: true },
  dutyEndAt: { type: Date, required: true, immutable: true },
  status: { type: String, enum: assignmentStatuses, required: true, default: 'assigned' },
  note: { type: String, trim: true, maxlength: 500 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false });

crewAssignmentSchema.index({ organizationId: 1, operationId: 1, crewMemberId: 1, role: 1 }, { unique: true });
crewAssignmentSchema.index({ organizationId: 1, crewMemberId: 1, status: 1, dutyStartAt: 1, dutyEndAt: 1 });
crewAssignmentSchema.index({ organizationId: 1, operationId: 1, status: 1 });

export const CrewMember = model('CrewMember', crewMemberSchema);
export const CrewAssignment = model('CrewAssignment', crewAssignmentSchema);
