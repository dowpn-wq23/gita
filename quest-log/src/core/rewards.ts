import { BALANCE } from '../config/balance';
import type { Completion, DateKey, Difficulty, RewardFlag, Task } from './types';

export interface RewardResult {
  exp: number;
  gold: number;
  effectiveDifficulty: Difficulty;
  flags: RewardFlag[];
}

/**
 * 할일 하나를 완료했을 때의 보상을 계산한다.
 * @param todays 같은 게임 날짜에 이미 존재하는 완료 기록 (이번 완료는 제외)
 */
export function computeReward(
  task: Task,
  todays: Completion[],
  now: Date,
  opts: { quickCheckPenalty: boolean },
): RewardResult {
  const aa = BALANCE.antiAbuse;
  const flags: RewardFlag[] = [];

  let difficulty = task.difficulty;
  if (difficulty === 'hard') {
    const hardsToday = todays.filter((c) => c.effectiveDifficulty === 'hard').length;
    if (hardsToday >= aa.hardDailyLimit) {
      difficulty = 'normal';
      flags.push('hardCapped');
    }
  }

  const base = BALANCE.rewards[difficulty];
  let mult = 1;

  if (todays.length >= aa.dailyFullRewardCount) {
    mult *= aa.overflowMultiplier;
    flags.push('overflow');
  }

  // 반복 할일은 '오늘 처음 생긴' 게 아니므로 생성 직후 감액 대상이 아니다.
  if (opts.quickCheckPenalty && task.repeat.kind === 'none') {
    const ageSec = (now.getTime() - new Date(task.createdAt).getTime()) / 1000;
    if (ageSec < aa.quickCheckSeconds) {
      mult *= aa.quickCheckMultiplier;
      flags.push('quick');
    }
  }

  return {
    exp: Math.max(1, Math.round(base.exp * mult)),
    gold: Math.round(base.gold * mult),
    effectiveDifficulty: difficulty,
    flags,
  };
}

export function completionsOn(completions: Completion[], date: DateKey): Completion[] {
  return completions.filter((c) => c.date === date);
}

export const FLAG_LABELS: Record<RewardFlag, string> = {
  overflow: `오늘 보상 한도 초과 ×${BALANCE.antiAbuse.overflowMultiplier}`,
  quick: `방금 만든 할일 ×${BALANCE.antiAbuse.quickCheckMultiplier}`,
  hardCapped: `'어려움' 하루 ${BALANCE.antiAbuse.hardDailyLimit}개 초과 → 보통`,
};
