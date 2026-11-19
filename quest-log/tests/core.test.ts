import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/config/balance';
import { createInitialState } from '../src/config/defaults';
import { addTask, deleteCategory, toggleComplete } from '../src/core/actions';
import { addDays, gameDate } from '../src/core/date';
import { expToNext, levelFromTotalExp, totalExpForLevel } from '../src/core/leveling';
import { BackupError, parseBackup, toBackup } from '../src/core/migrate';
import { todayEntries } from '../src/core/schedule';
import type { GameState, Task } from '../src/core/types';

const at = (iso: string) => new Date(iso);
const OLD = at('2026-01-01T09:00:00');

function withTask(s: GameState, partial: Partial<Task> = {}, now = OLD): { s: GameState; id: string } {
  const next = addTask(
    s,
    { title: partial.title ?? '퀘스트', categoryId: s.categories[0].id, difficulty: 'normal', repeat: { kind: 'none' }, ...partial },
    now,
  );
  return { s: next, id: next.tasks[next.tasks.length - 1].id };
}

describe('날짜', () => {
  it('dayStartHour 이전은 전날로 집계', () => {
    expect(gameDate(at('2026-03-10T03:59:00'), 4)).toBe('2026-03-09');
    expect(gameDate(at('2026-03-10T04:00:00'), 4)).toBe('2026-03-10');
  });
  it('addDays는 월말을 넘긴다', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
  });
});

describe('레벨 곡선', () => {
  it('Lv1 → 2는 60 EXP', () => {
    expect(expToNext(1)).toBe(60);
    expect(levelFromTotalExp(59).level).toBe(1);
    expect(levelFromTotalExp(60).level).toBe(2);
  });
  it('필요 EXP는 단조 증가', () => {
    for (let l = 1; l < 98; l++) expect(expToNext(l + 1)).toBeGreaterThan(expToNext(l));
  });
  it('누적 EXP와 레벨 계산이 일치', () => {
    for (const l of [2, 5, 10, 50, 99]) expect(levelFromTotalExp(totalExpForLevel(l)).level).toBe(l);
  });
  it('만렙 처리', () => {
    const info = levelFromTotalExp(1e12);
    expect(info.level).toBe(BALANCE.leveling.maxLevel);
    expect(info.isMax).toBe(true);
  });
});

describe('완료와 보상', () => {
  it('완료하면 EXP·골드 지급, 해제하면 정확히 회수', () => {
    const { s, id } = withTask(createInitialState(OLD));
    const now = at('2026-03-10T12:00:00');
    const r1 = toggleComplete(s, id, now);
    expect(r1.state.player.totalExp).toBe(BALANCE.rewards.normal.exp);
    expect(r1.state.player.gold).toBe(BALANCE.rewards.normal.gold);
    const r2 = toggleComplete(r1.state, id, now);
    expect(r2.state.player.totalExp).toBe(0);
    expect(r2.state.player.gold).toBe(0);
    expect(r2.state.completions).toHaveLength(0);
  });

  it('레벨업 이벤트 발생', () => {
    let { s, id } = withTask(createInitialState(OLD), { difficulty: 'hard' });
    s = { ...s, player: { ...s.player, totalExp: 55 } };
    const r = toggleComplete(s, id, at('2026-03-10T12:00:00'));
    expect(r.events).toContainEqual({ type: 'levelUp', from: 1, to: 2 });
  });

  it('생성 직후 체크는 감액 (설정으로 끌 수 있음)', () => {
    const created = at('2026-03-10T12:00:00');
    const { s, id } = withTask(createInitialState(OLD), {}, created);
    const soon = at('2026-03-10T12:00:30');
    const r = toggleComplete(s, id, soon);
    expect(r.state.completions[0].flags).toContain('quick');
    expect(r.state.player.totalExp).toBe(Math.round(25 * BALANCE.antiAbuse.quickCheckMultiplier));

    const off = { ...s, settings: { ...s.settings, quickCheckPenalty: false } };
    expect(toggleComplete(off, id, soon).state.player.totalExp).toBe(25);
  });

  it('하루 전액 보상 개수를 넘기면 감액', () => {
    let s = createInitialState(OLD);
    const ids: string[] = [];
    for (let i = 0; i < BALANCE.antiAbuse.dailyFullRewardCount + 1; i++) {
      const r = withTask(s, { title: `q${i}`, difficulty: 'easy' });
      s = r.s;
      ids.push(r.id);
    }
    const now = at('2026-03-10T12:00:00');
    for (const id of ids) s = toggleComplete(s, id, now).state;
    const last = s.completions[s.completions.length - 1];
    expect(last.flags).toContain('overflow');
    expect(last.exp).toBe(1); // 10 × 0.1
  });

  it("'어려움'은 하루 제한 초과 시 '보통'으로", () => {
    let s = createInitialState(OLD);
    const ids: string[] = [];
    for (let i = 0; i < BALANCE.antiAbuse.hardDailyLimit + 1; i++) {
      const r = withTask(s, { title: `h${i}`, difficulty: 'hard' });
      s = r.s;
      ids.push(r.id);
    }
    const now = at('2026-03-10T12:00:00');
    for (const id of ids) s = toggleComplete(s, id, now).state;
    const last = s.completions[s.completions.length - 1];
    expect(last.effectiveDifficulty).toBe('normal');
    expect(last.exp).toBe(BALANCE.rewards.normal.exp);
  });

  it('지난 날 완료한 일반 퀘스트는 해제 불가', () => {
    const { s, id } = withTask(createInitialState(OLD));
    const done = toggleComplete(s, id, at('2026-03-10T12:00:00')).state;
    const next = toggleComplete(done, id, at('2026-03-11T12:00:00'));
    expect(next.state).toBe(done);
  });

  it('반복 퀘스트는 날마다 따로 완료', () => {
    const { s, id } = withTask(createInitialState(OLD), { repeat: { kind: 'daily' } });
    const d1 = toggleComplete(s, id, at('2026-03-10T12:00:00')).state;
    const d2 = toggleComplete(d1, id, at('2026-03-11T12:00:00')).state;
    expect(d2.completions).toHaveLength(2);
    expect(d2.player.totalExp).toBe(50);
  });
});

describe('오늘 목록', () => {
  it('요일 반복·기한·지남 판정', () => {
    let s = createInitialState(OLD);
    s = withTask(s, { title: '월수금', repeat: { kind: 'weekly', days: [1, 3, 5] } }).s;
    s = withTask(s, { title: '기한 지남', dueDate: '2026-03-09' }).s;
    s = withTask(s, { title: '미래', dueDate: '2026-03-20' }).s;
    s = withTask(s, { title: '언제든' }).s;
    // 2026-03-10은 화요일
    const titles = (d: string) => todayEntries(s.tasks, s.completions, d).map((e) => e.task.title);
    expect(titles('2026-03-10').sort()).toEqual(['기한 지남', '언제든'].sort());
    expect(titles('2026-03-11')).toContain('월수금');
    const overdue = todayEntries(s.tasks, s.completions, '2026-03-10').find((e) => e.task.title === '기한 지남');
    expect(overdue?.overdue).toBe(true);
  });
});

describe('카테고리', () => {
  it('삭제 시 퀘스트는 남은 분류로 이동, 마지막 1개는 삭제 불가', () => {
    let s = createInitialState(OLD);
    const first = s.categories[0].id;
    s = withTask(s).s;
    s = deleteCategory(s, first);
    expect(s.tasks[0].categoryId).toBe(s.categories[0].id);
    let only = { ...s, categories: [s.categories[0]] };
    expect(deleteCategory(only, only.categories[0].id)).toBe(only);
  });
});

describe('백업', () => {
  it('내보내기 → 가져오기 왕복', () => {
    const s = withTask(createInitialState(OLD)).s;
    const text = JSON.stringify(toBackup(s, OLD));
    expect(parseBackup(text)).toEqual(s);
  });
  it('잘못된 파일 거부', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"other"}')).toThrow(BackupError);
    const future = { app: 'quest-log', state: { ...createInitialState(), schemaVersion: 999 } };
    expect(() => parseBackup(JSON.stringify(future))).toThrow(/최신 버전/);
  });
});
