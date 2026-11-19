import { BALANCE } from '../config/balance';
import type { DateKey } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** 로컬 시각 기준, dayStartHour 이전이면 전날로 취급한 '게임 날짜' */
export function gameDate(now: Date, dayStartHour: number = BALANCE.dayStartHour): DateKey {
  const d = new Date(now.getTime());
  if (d.getHours() < dayStartHour) d.setDate(d.getDate() - 1);
  return toKey(d);
}

export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 0=일 … 6=토 */
export function weekday(key: DateKey): number {
  return fromKey(key).getDay();
}

export function addDays(key: DateKey, days: number): DateKey {
  const d = fromKey(key);
  d.setDate(d.getDate() + days);
  return toKey(d);
}

export const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

export function formatKey(key: DateKey): string {
  const d = fromKey(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY_LABELS[d.getDay()]})`;
}
