export type Difficulty = 'easy' | 'normal' | 'hard';
export type StatKey = 'STR' | 'INT' | 'DEX' | 'WIL';

/** 'YYYY-MM-DD' (게임 날짜, dayStartHour 경계 적용) */
export type DateKey = string;

export type Repeat =
  | { kind: 'none' }
  | { kind: 'daily' }
  /** days: 0=일 … 6=토 */
  | { kind: 'weekly'; days: number[] };

export interface Task {
  id: string;
  title: string;
  note?: string;
  categoryId: string;
  difficulty: Difficulty;
  repeat: Repeat;
  /** 반복 없음일 때만 사용. 없으면 '언제든' 할일 */
  dueDate?: DateKey;
  createdAt: string;
  archived?: boolean;
}

export type RewardFlag = 'overflow' | 'quick' | 'hardCapped';

export interface Completion {
  id: string;
  taskId: string;
  date: DateKey;
  completedAt: string;
  /** 실제 지급액. 체크 해제 시 정확히 이만큼 회수한다. */
  exp: number;
  gold: number;
  /** 보상 계산에 실제로 쓰인 난이도 (어려움 제한 적용 후) */
  effectiveDifficulty: Difficulty;
  flags: RewardFlag[];
}

export interface Category {
  id: string;
  name: string;
  stat: StatKey;
  color: string;
}

export interface Player {
  name: string;
  totalExp: number;
  gold: number;
  createdAt: string;
}

export interface Settings {
  /** 생성 직후 체크 감액 사용 여부 */
  quickCheckPenalty: boolean;
  sound: boolean;
  lastExportAt?: string;
}

export interface GameState {
  schemaVersion: number;
  player: Player;
  tasks: Task[];
  completions: Completion[];
  categories: Category[];
  settings: Settings;
}

/** 상태 변경 결과로 UI에 알릴 일 (연출용) */
export type GameEvent =
  | { type: 'reward'; exp: number; gold: number; flags: RewardFlag[] }
  | { type: 'refund'; exp: number; gold: number }
  | { type: 'levelUp'; from: number; to: number }
  | { type: 'levelDown'; from: number; to: number };
