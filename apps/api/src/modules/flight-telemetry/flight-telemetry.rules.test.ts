import {describe,expect,it} from 'vitest';
import {getTelemetryFreshness,isTrackableOperationStatus} from './flight-telemetry.rules.js';
describe('flight telemetry rules',()=>{
 const now=new Date('2026-11-28T12:00:00.000Z');
 it('marks recent observations fresh',()=>expect(getTelemetryFreshness(new Date(now.getTime()-60_000),now)).toBe('fresh'));
 it('marks old observations stale',()=>expect(getTelemetryFreshness(new Date(now.getTime()-181_000),now)).toBe('stale'));
 it('rejects future-dated freshness',()=>expect(getTelemetryFreshness(new Date(now.getTime()+31_000),now)).toBe('future-dated'));
 it('allows tracking only after departure',()=>{expect(isTrackableOperationStatus('in_air')).toBe(true);expect(isTrackableOperationStatus('scheduled')).toBe(false);});
});
