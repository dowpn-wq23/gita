import { gameDate } from './date';
import { levelFromTotalExp } from './leveling';
import { completionsOn, computeReward } from './rewards';
import type { Category, Completion, GameEvent, GameState, Task } from './types';

export interface ActionResult {
  state: GameState;
  events: GameEvent[];
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export type TaskInput = Pick<Task, 'title' | 'categoryId' | 'difficulty' | 'repeat'> &
  Partial<Pick<Task, 'note' | 'dueDate'>>;

function normalizeTaskInput<T extends Partial<TaskInput>>(input: T): T {
  const out = { ...input };
  if (out.title !== undefined) out.title = out.title.trim();
  if (out.note !== undefined) out.note = out.note.trim() || undefined;
  // 반복 할일에는 기한이 의미 없음
  if (out.repeat && out.repeat.kind !== 'none') out.dueDate = undefined;
  if (out.repeat?.kind === 'weekly') {
    out.repeat = { kind: 'weekly', days: [...new Set(out.repeat.days)].sort() };
  }
  return out;
}

export function addTask(state: GameState, input: TaskInput, now: Date): GameState {
  const clean = normalizeTaskInput(input);
  if (!clean.title) return state;
  const task: Task = { id: newId(), createdAt: now.toISOString(), ...clean };
  return { ...state, tasks: [...state.tasks, task] };
}

export function updateTask(state: GameState, id: string, patch: Partial<TaskInput>): GameState {
  const clean = normalizeTaskInput(patch);
  if (clean.title !== undefined && !clean.title) return state;
  return {
    ...state,
    tasks: state.tasks.map((t) => {
      if (t.id !== id) return t;
      const next: Task = { ...t, ...clean };
      if (next.repeat.kind !== 'none') delete next.dueDate;
      return next;
    }),
  };
}

/** 삭제해도 이미 받은 보상(완료 기록)은 유지한다. */
export function deleteTask(state: GameState, id: string): GameState {
  return { ...state, tasks: state.tasks.filter((t) => t.id !== id) };
}

function levelEvents(beforeExp: number, afterExp: number): GameEvent[] {
  const from = levelFromTotalExp(beforeExp).level;
  const to = levelFromTotalExp(afterExp).level;
  if (to > from) return [{ type: 'levelUp', from, to }];
  if (to < from) return [{ type: 'levelDown', from, to }];
  return [];
}

/**
 * 오늘 기준으로 할일 완료 ↔ 해제를 토글한다.
 * - 완료: 보상 계산 후 지급
 * - 해제: 오늘 완료 기록만 해제 가능, 지급액 그대로 회수
 */
export function toggleComplete(state: GameState, taskId: string, now: Date): ActionResult {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return { state, events: [] };
  const today = gameDate(now);

  const existing = state.completions.find(
    (c) => c.taskId === taskId && (task.repeat.kind === 'none' || c.date === today),
  );

  if (existing) {
    if (existing.date !== today) return { state, events: [] }; // 지난 날 기록은 해제 불가
    const totalExp = Math.max(0, state.player.totalExp - existing.exp);
    const gold = Math.max(0, state.player.gold - existing.gold);
    return {
      state: {
        ...state,
        player: { ...state.player, totalExp, gold },
        completions: state.completions.filter((c) => c.id !== existing.id),
      },
      events: [
        { type: 'refund', exp: existing.exp, gold: existing.gold },
        ...levelEvents(state.player.totalExp, totalExp),
      ],
    };
  }

  const todays = completionsOn(state.completions, today);
  const reward = computeReward(task, todays, now, {
    quickCheckPenalty: state.settings.quickCheckPenalty,
  });
  const completion: Completion = {
    id: newId(),
    taskId,
    date: today,
    completedAt: now.toISOString(),
    ...reward,
  };
  const totalExp = state.player.totalExp + reward.exp;
  return {
    state: {
      ...state,
      player: { ...state.player, totalExp, gold: state.player.gold + reward.gold },
      completions: [...state.completions, completion],
    },
    events: [
      { type: 'reward', exp: reward.exp, gold: reward.gold, flags: reward.flags },
      ...levelEvents(state.player.totalExp, totalExp),
    ],
  };
}

// ── 카테고리 ─────────────────────────────────────────────

export function addCategory(state: GameState, input: Omit<Category, 'id'>): GameState {
  const name = input.name.trim();
  if (!name) return state;
  return { ...state, categories: [...state.categories, { ...input, name, id: newId() }] };
}

export function updateCategory(state: GameState, id: string, patch: Partial<Omit<Category, 'id'>>): GameState {
  if (patch.name !== undefined && !patch.name.trim()) return state;
  return {
    ...state,
    categories: state.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  };
}

/** 카테고리 삭제 시 해당 할일은 fallbackId 카테고리로 옮긴다. 마지막 1개는 삭제 불가. */
export function deleteCategory(state: GameState, id: string): GameState {
  const remaining = state.categories.filter((c) => c.id !== id);
  if (remaining.length === 0) return state;
  const fallbackId = remaining[0].id;
  return {
    ...state,
    categories: remaining,
    tasks: state.tasks.map((t) => (t.categoryId === id ? { ...t, categoryId: fallbackId } : t)),
  };
}

export function renamePlayer(state: GameState, name: string): GameState {
  const n = name.trim().slice(0, 12);
  if (!n) return state;
  return { ...state, player: { ...state.player, name: n } };
}
