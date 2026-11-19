import { computed, signal } from '@preact/signals';
import { createStore, get, set } from 'idb-keyval';
import { createInitialState } from '../config/defaults';
import { gameDate } from '../core/date';
import { migrate, parseBackup, toBackup } from '../core/migrate';
import type { GameEvent, GameState } from '../core/types';
import { levelFromTotalExp } from '../core/leveling';

const idb = createStore('quest-log', 'kv');
const KEY = 'state';
const PREV_KEY = 'state-prev';

export const state = signal<GameState>(createInitialState());
export const loaded = signal(false);
export const storageError = signal<string | null>(null);

/** 게임 날짜. 1분마다 갱신해서 새벽 4시가 지나면 '오늘'이 바뀐다. */
export const today = signal(gameDate(new Date()));
setInterval(() => {
  const d = gameDate(new Date());
  if (d !== today.value) today.value = d;
}, 60_000);

export const levelInfo = computed(() => levelFromTotalExp(state.value.player.totalExp));

// ── 이벤트 버스 (연출용) ──────────────────────────────────
type Listener = (events: GameEvent[]) => void;
const listeners = new Set<Listener>();
export function onGameEvents(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** 상태 변경 + 저장 + 이벤트 발행 */
export function commit(next: GameState, events: GameEvent[] = []): void {
  state.value = next;
  scheduleSave();
  if (events.length) listeners.forEach((fn) => fn(events));
}

// ── 저장 ──────────────────────────────────────────────────
let saveTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 300);
}

async function saveNow() {
  try {
    await set(KEY, state.value, idb);
    storageError.value = null;
  } catch (e) {
    storageError.value = '저장에 실패했습니다. 백업을 내보내 두세요.';
    console.error(e);
  }
}

// 탭을 닫거나 백그라운드로 갈 때 대기 중인 저장을 즉시 실행
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = undefined;
      void saveNow();
    }
  });
}

/** 누락된 설정값 등을 기본값으로 채운다 */
function withDefaults(s: GameState): GameState {
  const init = createInitialState();
  return { ...s, settings: { ...init.settings, ...s.settings } };
}

export async function loadState(): Promise<void> {
  try {
    const raw = await get(KEY, idb);
    if (raw) state.value = withDefaults(migrate(raw));
  } catch (e) {
    console.error(e);
    storageError.value = '저장된 데이터를 불러오지 못했습니다. 백업 파일로 복원할 수 있습니다.';
  } finally {
    loaded.value = true;
  }
  // 브라우저가 저장 공간을 임의로 비우지 않도록 요청 (지원 브라우저만)
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* 무시 */
  }
}

// ── 백업 ──────────────────────────────────────────────────
export function exportBackup(): void {
  const now = new Date();
  const next: GameState = { ...state.value, settings: { ...state.value.settings, lastExportAt: now.toISOString() } };
  const blob = new Blob([JSON.stringify(toBackup(next, now), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `quest-log-backup-${gameDate(now).replaceAll('-', '')}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  commit(next);
}

/** 백업 파일 내용을 검증하고 현재 상태를 교체한다. 실패 시 BackupError throw. */
export async function importBackup(text: string): Promise<void> {
  const next = withDefaults(parseBackup(text));
  await set(PREV_KEY, state.value, idb); // 직전 상태 보관 (만일을 위해)
  commit(next);
  await saveNow();
}

export async function resetAll(): Promise<void> {
  await set(PREV_KEY, state.value, idb);
  commit(createInitialState());
  await saveNow();
}
