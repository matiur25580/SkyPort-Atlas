export const turnaroundTransitions: Record<string, readonly string[]> = {
  planned: ['in_progress', 'cancelled'],
  in_progress: ['disrupted', 'completed', 'cancelled'],
  disrupted: ['in_progress', 'cancelled'],
  completed: [],
  cancelled: [],
};

export const groundTaskTransitions: Record<string, readonly string[]> = {
  pending: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'blocked', 'cancelled'],
  in_progress: ['blocked', 'completed'],
  blocked: ['assigned', 'in_progress', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function isAllowedTurnaroundTransition(from: string, to: string): boolean {
  return turnaroundTransitions[from]?.includes(to) ?? false;
}

export function isAllowedGroundTaskTransition(from: string, to: string): boolean {
  return groundTaskTransitions[from]?.includes(to) ?? false;
}

export function summarizeGroundReadiness(tasks: Array<{ status: string; priority: string }>) {
  const counts = {
    total: tasks.length,
    pending: 0,
    assigned: 0,
    inProgress: 0,
    blocked: 0,
    completed: 0,
    cancelled: 0,
    urgentOpen: 0,
  };
  for (const task of tasks) {
    if (task.status === 'pending') counts.pending += 1;
    if (task.status === 'assigned') counts.assigned += 1;
    if (task.status === 'in_progress') counts.inProgress += 1;
    if (task.status === 'blocked') counts.blocked += 1;
    if (task.status === 'completed') counts.completed += 1;
    if (task.status === 'cancelled') counts.cancelled += 1;
    if (task.priority === 'urgent' && !['completed', 'cancelled'].includes(task.status)) counts.urgentOpen += 1;
  }
  const open = counts.pending + counts.assigned + counts.inProgress + counts.blocked;
  return {
    ...counts,
    open,
    allTasksResolved: open === 0,
    operationalReadiness: open === 0 && counts.total > 0 ? 'tasks_resolved' : 'tasks_outstanding',
    disclaimer: 'Task resolution is an administrative summary only; it is not an aircraft airworthiness, safety, or dispatch-release determination.',
  };
}
