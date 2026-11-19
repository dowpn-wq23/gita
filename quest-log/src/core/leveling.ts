import { BALANCE } from '../config/balance';

const { base, exponent, maxLevel } = BALANCE.leveling;

/** 레벨 L에서 L+1로 가는 데 필요한 EXP */
export function expToNext(level: number): number {
  return Math.round(base * Math.pow(level, exponent));
}

// 누적 EXP 테이블: CUMULATIVE[L] = 레벨 L에 도달하기 위한 누적 EXP (CUMULATIVE[1] = 0)
const CUMULATIVE: number[] = [0, 0];
for (let l = 1; l < maxLevel; l++) CUMULATIVE[l + 1] = CUMULATIVE[l] + expToNext(l);

export function totalExpForLevel(level: number): number {
  return CUMULATIVE[Math.max(1, Math.min(level, maxLevel))];
}

export interface LevelInfo {
  level: number;
  /** 현재 레벨 안에서 쌓은 EXP */
  current: number;
  /** 현재 레벨에서 다음 레벨까지 필요한 EXP (만렙이면 0) */
  needed: number;
  isMax: boolean;
}

export function levelFromTotalExp(totalExp: number): LevelInfo {
  const exp = Math.max(0, totalExp);
  let level = 1;
  while (level < maxLevel && CUMULATIVE[level + 1] <= exp) level++;
  const isMax = level >= maxLevel;
  return {
    level,
    current: exp - CUMULATIVE[level],
    needed: isMax ? 0 : expToNext(level),
    isMax,
  };
}

export function appearanceTier(level: number) {
  const tiers = BALANCE.appearanceTiers;
  let tier: (typeof tiers)[number] = tiers[0];
  for (const t of tiers) if (level >= t.minLevel) tier = t;
  return tier;
}
