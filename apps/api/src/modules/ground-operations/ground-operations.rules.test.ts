import { describe, expect, it } from 'vitest';
import {
  isAllowedGroundTaskTransition, isAllowedTurnaroundTransition, summarizeGroundReadiness,
} from './ground-operations.rules.js';

describe('turnaround lifecycle', () => {
  it('allows planned, active, disrupted, and terminal transitions', () => {
    expect(isAllowedTurnaroundTransition('planned', 'in_progress')).toBe(true);
    expect(isAllowedTurnaroundTransition('in_progress', 'disrupted')).toBe(true);
    expect(isAllowedTurnaroundTransition('disrupted', 'in_progress')).toBe(true);
    expect(isAllowedTurnaroundTransition('in_progress', 'completed')).toBe(true);
  });
  it('keeps completed and cancelled turnarounds terminal', () => {
    expect(isAllowedTurnaroundTransition('completed', 'in_progress')).toBe(false);
    expect(isAllowedTurnaroundTransition('cancelled', 'in_progress')).toBe(false);
  });
});

describe('ground task lifecycle', () => {
  it('enforces assignment, execution, blocking, and completion steps', () => {
    expect(isAllowedGroundTaskTransition('pending', 'assigned')).toBe(true);
    expect(isAllowedGroundTaskTransition('assigned', 'in_progress')).toBe(true);
    expect(isAllowedGroundTaskTransition('in_progress', 'blocked')).toBe(true);
    expect(isAllowedGroundTaskTransition('blocked', 'in_progress')).toBe(true);
    expect(isAllowedGroundTaskTransition('in_progress', 'completed')).toBe(true);
  });
  it('keeps completed and cancelled tasks terminal', () => {
    expect(isAllowedGroundTaskTransition('completed', 'in_progress')).toBe(false);
    expect(isAllowedGroundTaskTransition('cancelled', 'assigned')).toBe(false);
  });
});

describe('ground readiness summary', () => {
  it('counts unresolved, blocked, and urgent tasks without claiming aircraft readiness', () => {
    const result = summarizeGroundReadiness([
      { status: 'completed', priority: 'normal' },
      { status: 'blocked', priority: 'urgent' },
      { status: 'assigned', priority: 'high' },
      { status: 'cancelled', priority: 'normal' },
    ]);
    expect(result.total).toBe(4);
    expect(result.open).toBe(2);
    expect(result.blocked).toBe(1);
    expect(result.urgentOpen).toBe(1);
    expect(result.operationalReadiness).toBe('tasks_outstanding');
    expect(result.disclaimer).toContain('not an aircraft airworthiness');
  });
  it('marks a fully resolved task set as administratively resolved', () => {
    const result = summarizeGroundReadiness([
      { status: 'completed', priority: 'normal' },
      { status: 'cancelled', priority: 'low' },
    ]);
    expect(result.allTasksResolved).toBe(true);
    expect(result.operationalReadiness).toBe('tasks_resolved');
  });
});
