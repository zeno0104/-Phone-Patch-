/** 시간 계산 도우미. 전부 폰의 현지 시각 기준, 값은 밀리초. */

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

/** base 날짜의 hh:mm 시각 */
export function atTime(base: number, hhmm: string): number {
  const d = new Date(base);
  const [h, m] = hhmm.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

/** 밀리초 → "01:12" */
export function hhmm(t: number): string {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** 그날 0시 */
export function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** 이번 주 월요일 0시 */
export function startOfWeek(t: number): number {
  const d = new Date(startOfDay(t));
  const back = (d.getDay() + 6) % 7; // 월=0 … 일=6
  return d.getTime() - back * DAY;
}

/** "20261130" */
export function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
}

/** "11월 30일" */
export function monthDay(t: number): string {
  const d = new Date(t);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export type Range = { start: number; end: number };

/** end로 끝나는 야간근로 구간 */
function nightEndingAt(end: number, nightStart: string): Range {
  let start = atTime(end, nightStart);
  if (start >= end) start -= DAY;
  return { start, end };
}

/** 이미 끝난 가장 최근 야간근로 구간 (어젯밤) */
export function lastCompletedNight(now: number, nightStart: string, nightEnd: string): Range {
  let end = atTime(now, nightEnd);
  if (end > now) end -= DAY;
  return nightEndingAt(end, nightStart);
}

/** 지금이 야간근로 시간인가 */
export function isNight(now: number, nightStart: string, nightEnd: string): boolean {
  let end = atTime(now, nightEnd);
  if (end <= now) end += DAY;
  return now >= nightEndingAt(end, nightStart).start;
}

/** 세션들이 [a, b]와 겹치는 분 */
export function overlapMinutes(sessions: Range[], a: number, b: number): number {
  let ms = 0;
  for (const s of sessions) {
    const lo = Math.max(s.start, a);
    const hi = Math.min(s.end, b);
    if (hi > lo) ms += hi - lo;
  }
  return Math.round(ms / MIN);
}
