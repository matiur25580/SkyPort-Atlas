import {describe,expect,it} from 'vitest';
import {analyzeTelemetryTrack,getTelemetryFreshness,isTrackableOperationStatus} from './flight-telemetry.rules.js';
describe('flight telemetry rules',()=>{
 const now=new Date('2026-11-28T12:00:00.000Z');
 it('marks recent observations fresh',()=>expect(getTelemetryFreshness(new Date(now.getTime()-60_000),now)).toBe('fresh'));
 it('marks old observations stale',()=>expect(getTelemetryFreshness(new Date(now.getTime()-181_000),now)).toBe('stale'));
 it('rejects future-dated freshness',()=>expect(getTelemetryFreshness(new Date(now.getTime()+31_000),now)).toBe('future-dated'));
 it('allows tracking only after departure',()=>{expect(isTrackableOperationStatus('in_air')).toBe(true);expect(isTrackableOperationStatus('scheduled')).toBe(false);});
 it('flags a large position jump and keeps chronological order',()=>{
  const result=analyzeTelemetryTrack([
   {observedAt:'2026-11-28T12:01:00Z',latitude:30,longitude:40,classification:'simulated'},
   {observedAt:'2026-11-28T12:00:00Z',latitude:0,longitude:0,classification:'operator-entered'},
  ]);
  expect(new Date(result.points[0]!.observedAt).getTime()).toBeLessThan(new Date(result.points[1]!.observedAt).getTime());
  expect(result.signals.some(s=>s.code==='implausible_ground_speed')).toBe(true);
 });
 it('does not flag a stationary position pair as implausible',()=>{
  const result=analyzeTelemetryTrack([
   {observedAt:'2026-11-28T12:00:00Z',latitude:10,longitude:20,classification:'simulated'},
   {observedAt:'2026-11-28T12:01:00Z',latitude:10,longitude:20,classification:'simulated'},
  ]);
  expect(result.signals.filter(s=>s.severity==='warning')).toHaveLength(0);
 });
});
