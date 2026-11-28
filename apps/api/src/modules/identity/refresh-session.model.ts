import { Schema, model, type InferSchemaType } from 'mongoose';

const refreshSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true, unique: true, select: false },
  familyId: { type: String, required: true, index: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date },
  replacedBySessionId: { type: Schema.Types.ObjectId, ref: 'RefreshSession' },
  userAgent: { type: String, maxlength: 300 },
  ipAddress: { type: String, maxlength: 80 },
}, { timestamps: true, versionKey: false });
refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refreshSessionSchema.index({ userId: 1, revokedAt: 1, expiresAt: 1 });
export type RefreshSessionDocument = InferSchemaType<typeof refreshSessionSchema>;
export const RefreshSession = model('RefreshSession', refreshSessionSchema);
