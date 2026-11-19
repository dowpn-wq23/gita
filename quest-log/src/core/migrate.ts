import type { GameState } from './types';

export const CURRENT_SCHEMA_VERSION = 1;
export const BACKUP_APP_ID = 'quest-log';

/**
 * 버전별 마이그레이션. MIGRATIONS[n]은 버전 n 상태를 n+1로 바꾼다.
 * 스키마를 바꿀 때마다 여기에 함수를 추가하고 CURRENT_SCHEMA_VERSION을 올린다.
 */
const MIGRATIONS: Record<number, (s: any) => any> = {};

export class BackupError extends Error {}

export function migrate(raw: any): GameState {
  if (!raw || typeof raw !== 'object') throw new BackupError('데이터 형식이 올바르지 않습니다.');
  let s = raw;
  let v = typeof s.schemaVersion === 'number' ? s.schemaVersion : 0;
  if (v > CURRENT_SCHEMA_VERSION) {
    throw new BackupError('더 최신 버전의 앱에서 만든 데이터입니다. 앱을 업데이트해 주세요.');
  }
  while (v < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) throw new BackupError(`지원하지 않는 데이터 버전입니다 (v${v}).`);
    s = step(s);
    v++;
    s.schemaVersion = v;
  }
  validate(s);
  return s as GameState;
}

function validate(s: any): void {
  const ok =
    s.player &&
    typeof s.player.totalExp === 'number' &&
    typeof s.player.gold === 'number' &&
    Array.isArray(s.tasks) &&
    Array.isArray(s.completions) &&
    Array.isArray(s.categories) &&
    s.categories.length > 0 &&
    s.settings &&
    typeof s.settings === 'object';
  if (!ok) throw new BackupError('필수 항목이 빠진 데이터입니다.');
  for (const t of s.tasks) {
    if (typeof t.id !== 'string' || typeof t.title !== 'string' || !t.repeat) {
      throw new BackupError('할일 데이터가 손상되었습니다.');
    }
  }
}

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  state: GameState;
}

export function toBackup(state: GameState, now: Date): BackupFile {
  return { app: BACKUP_APP_ID, schemaVersion: state.schemaVersion, exportedAt: now.toISOString(), state };
}

export function parseBackup(text: string): GameState {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError('JSON 파일을 읽을 수 없습니다.');
  }
  if (data?.app !== BACKUP_APP_ID || !data.state) {
    throw new BackupError('퀘스트 로그 백업 파일이 아닙니다.');
  }
  return migrate(data.state);
}
