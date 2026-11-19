import type { Category, GameState } from '../core/types';
import { CURRENT_SCHEMA_VERSION } from '../core/migrate';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-exercise', name: '운동', stat: 'STR', color: '#d8503c' },
  { id: 'cat-study', name: '공부', stat: 'INT', color: '#3c78d8' },
  { id: 'cat-work', name: '업무', stat: 'INT', color: '#5a5ab4' },
  { id: 'cat-chores', name: '집안일', stat: 'DEX', color: '#3ca05a' },
  { id: 'cat-self', name: '자기관리', stat: 'WIL', color: '#b45ab4' },
  { id: 'cat-etc', name: '기타', stat: 'WIL', color: '#8c7850' },
];

export function createInitialState(now: Date = new Date()): GameState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    player: { name: '주인공', totalExp: 0, gold: 0, createdAt: now.toISOString() },
    tasks: [],
    completions: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    settings: { quickCheckPenalty: true, sound: true },
  };
}
