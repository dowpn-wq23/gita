import { weekday } from './date';
import type { Completion, DateKey, Task } from './types';

export interface TodayEntry {
  task: Task;
  /** 오늘(해당 날짜) 완료 기록 */
  completion?: Completion;
  overdue: boolean;
}

/** 반복 할일이 해당 날짜에 예정되어 있는지 */
export function isScheduledOn(task: Task, date: DateKey): boolean {
  switch (task.repeat.kind) {
    case 'daily':
      return true;
    case 'weekly':
      return task.repeat.days.includes(weekday(date));
    case 'none':
      return false;
  }
}

/** 반복 없는 할일이 완료됐는지 (어느 날이든) */
export function findOneOffCompletion(task: Task, completions: Completion[]): Completion | undefined {
  return completions.find((c) => c.taskId === task.id);
}

/**
 * 오늘 목록. 규칙은 DESIGN.md §3 '오늘 보기 규칙'.
 */
export function todayEntries(tasks: Task[], completions: Completion[], today: DateKey): TodayEntry[] {
  const out: TodayEntry[] = [];
  for (const task of tasks) {
    if (task.archived) continue;
    if (task.repeat.kind === 'none') {
      const done = findOneOffCompletion(task, completions);
      if (done) {
        if (done.date === today) out.push({ task, completion: done, overdue: false });
        continue;
      }
      if (!task.dueDate || task.dueDate <= today) {
        out.push({ task, overdue: !!task.dueDate && task.dueDate < today });
      }
    } else if (isScheduledOn(task, today)) {
      const done = completions.find((c) => c.taskId === task.id && c.date === today);
      out.push({ task, completion: done, overdue: false });
    }
  }
  return sortEntries(out);
}

/** 미래 기한의 반복 없는 할일 (예정) */
export function upcomingTasks(tasks: Task[], completions: Completion[], today: DateKey): Task[] {
  return tasks
    .filter(
      (t) =>
        !t.archived &&
        t.repeat.kind === 'none' &&
        t.dueDate &&
        t.dueDate > today &&
        !findOneOffCompletion(t, completions),
    )
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1));
}

const DIFF_ORDER = { hard: 0, normal: 1, easy: 2 } as const;

function sortEntries(entries: TodayEntry[]): TodayEntry[] {
  return entries.sort((a, b) => {
    const doneA = a.completion ? 1 : 0;
    const doneB = b.completion ? 1 : 0;
    if (doneA !== doneB) return doneA - doneB;
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    const d = DIFF_ORDER[a.task.difficulty] - DIFF_ORDER[b.task.difficulty];
    if (d !== 0) return d;
    return a.task.createdAt < b.task.createdAt ? -1 : 1;
  });
}
