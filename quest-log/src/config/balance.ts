/**
 * 밸런스 수치 모음. 게임 숫자는 전부 여기서 조정한다.
 * (설명은 DESIGN.md §4~5 참고)
 */
export const BALANCE = {
  /** 하루가 바뀌는 시각(0~23). 이 시각 전의 체크는 전날로 집계된다. */
  dayStartHour: 4,

  /** 난이도별 기본 보상 */
  rewards: {
    easy: { exp: 10, gold: 3, statExp: 1 },
    normal: { exp: 25, gold: 8, statExp: 2 },
    hard: { exp: 50, gold: 15, statExp: 3 },
  },

  /** 레벨 곡선: 다음 레벨까지 필요 EXP = round(base × L^exponent) */
  leveling: {
    base: 60,
    exponent: 1.35,
    maxLevel: 99,
  },

  /** 어뷰징 방지 */
  antiAbuse: {
    /** 하루 N번째 완료까지 전액 지급 */
    dailyFullRewardCount: 10,
    /** 그 이후 보상 배율 */
    overflowMultiplier: 0.1,
    /** 생성 후 이 시간(초) 안에 완료하면 감액 */
    quickCheckSeconds: 60,
    quickCheckMultiplier: 0.2,
    /** 하루 '어려움' 보상 인정 개수. 초과분은 '보통'으로 계산 */
    hardDailyLimit: 3,
  },

  /** 일일 클리어 / 스트릭 (Phase 2) */
  dailyClear: {
    minTasks: 3,
    exp: 50,
    gold: 20,
    streakBonusPerDay: 0.1,
    streakBonusMaxDays: 5,
  },

  /** 능력치 (Phase 2) */
  stats: {
    initial: 5,
    perLevelUp: 1,
    statExpPerPoint: 10,
  },

  /** 캐릭터 기본 몸 외형 단계 (레벨 하한) */
  appearanceTiers: [
    { minLevel: 1, id: 'novice', name: '견습생' },
    { minLevel: 10, id: 'adventurer', name: '모험가' },
    { minLevel: 25, id: 'veteran', name: '숙련자' },
    { minLevel: 50, id: 'hero', name: '영웅' },
    { minLevel: 75, id: 'legend', name: '전설' },
  ],
} as const;

export type Balance = typeof BALANCE;
