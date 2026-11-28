import type { Types } from 'mongoose';
import { crewQualificationCodes } from './crew.model.js';

export function requiredQualification(role: string): string {
  return role === 'cabin_crew' ? 'CABIN_SAFETY' : 'PILOT_LICENSE';
}

export function hasCurrentQualification(
  qualifications: Array<{ code: string; expiresAt?: Date | null }>,
  code: string,
  now = new Date(),
): boolean {
  return qualifications.some((qualification) =>
    qualification.code === code && (!qualification.expiresAt || qualification.expiresAt > now),
  );
}

export function hasDutyOverlap(
  existing: Array<{ dutyStartAt: Date; dutyEndAt: Date }>,
  start: Date,
  end: Date,
): boolean {
  return existing.some((assignment) => start < assignment.dutyEndAt && end > assignment.dutyStartAt);
}

export function isKnownQualification(code: string): boolean {
  return (crewQualificationCodes as readonly string[]).includes(code);
}

export type CrewObjectId = Types.ObjectId;
