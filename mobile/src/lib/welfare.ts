import AsyncStorage from "@react-native-async-storage/async-storage";
import { type GearItem, type GearKind, type Look, SIGN_TEXTS } from "./gear";
import type { Agreement } from "./law";
import { getAgreement, getCravingApps, getUnionLedger } from "./storage";
import { DAY, MIN, dayKey, lastCompletedNight, overlapMinutes, startOfDay } from "./time";
import { type UnionEvent, getSessions, getUnionEvents, setWatcherLook, startWatcher } from "./usage";

/**
 * 워라밸 복지 (ADR-0006 확장, 기획서 v4 '워라밸 확장').
 * - 사내 복지 프로그램(휴게실) 완료 +10P
 * - 정시 퇴근한 밤 +30P, 무분규 하루 +20P
 * - 무분규 7일마다 엄지 연차 1일
 * - 복지몰에서 꾸미기 아이템 구매
 * - 사장님 미담(내가 쉬면서 한 일) → 노조 소식지
 * 원칙: 포인트는 쌓이기만 한다 (복지몰에서 쓰는 것만 줄어든다).
 */

const KEY = "welfare";

export type PointLog = { id: string; at: number; amount: number; note: string };
export type Deed = { at: number; text: string };

export type Welfare = {
  points: number;
  log: PointLog[];
  /** 산 아이템 종류 (band, hat …) */
  owned: string[];
  equipped: Look;
  /** 휴게 프로그램 포인트를 받은 휴게 사건 id */
  claimedRests: string[];
  /** 포인트를 받은 날·밤 ("d-20261130", "n-20261130") */
  credited: string[];
  /** 연차를 쓴 날들 */
  leaves: string[];
  /** 연차 결과 정산한 날 */
  leavesSettled: string[];
  deeds: Deed[];
};

const EMPTY: Welfare = { points: 0, log: [], owned: [], equipped: {}, claimedRests: [], credited: [], leaves: [], leavesSettled: [], deeds: [] };

export async function getWelfare(): Promise<Welfare> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return { ...EMPTY, equipped: {} };
  const w = { ...EMPTY, ...(JSON.parse(raw) as Welfare) };
  // 옛 복지몰(색마다 따로 산 아이템: "band-blue")을 종류 하나로 옮긴다
  w.owned = [...new Set(w.owned.map((id) => id.split("-")[0]))];
  const sign = w.equipped.sign;
  if (sign && !sign.startsWith("#")) w.equipped = { ...w.equipped, sign: "#FFFFFF", signText: sign };
  return w;
}

async function saveWelfare(w: Welfare): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(w));
}

export async function resetWelfare(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

function give(w: Welfare, id: string, amount: number, note: string, at = Date.now()) {
  w.points += amount;
  w.log.unshift({ id, at, amount, note });
  w.log = w.log.slice(0, 100);
}

// ── 사내 복지 프로그램 ─────────────────────

export type Program = { key: string; name: string; place: string; how: string; seconds: number; steps?: string[] };

export const PROGRAMS: Program[] = [
  { key: "stretch", name: "엄지 체조", place: "사내 체조실", how: "30초 동안 화면을 따라 손을 풀어요", seconds: 30, steps: ["주먹 쥐었다 펴기 5번", "엄지로 다른 손가락 끝을 차례로 톡톡", "손목을 천천히 크게 돌리기", "깍지 끼고 앞으로 쭉 밀기"] },
  { key: "library", name: "책 한 쪽", place: "사내 도서관", how: "종이책이든 전자책이든 딱 한 쪽만 읽어요", seconds: 0 },
  { key: "gym", name: "스쿼트 10개", place: "사내 헬스장", how: "자리에서 일어나 스쿼트 10개", seconds: 0 },
  { key: "cafe", name: "물 한 잔", place: "사내 카페", how: "일어나서 물 한 잔 마시고 오기", seconds: 0 },
  { key: "lounge", name: "멍때리기 1분", place: "멍때리기 라운지", how: "창밖이나 먼 곳을 1분 동안 바라봐요", seconds: 60 },
];

export type BreakState = {
  /** 가장 최근 휴게 수락 (없으면 null) */
  rest: UnionEvent | null;
  /** 휴게 끝나는 시각 */
  endsAt: number;
  /** 휴게 중 갈망 앱으로 돌아갔나 (판례 패러디) */
  violated: boolean;
  /** 이 휴게로 이미 포인트를 받았나 */
  claimed: boolean;
};

export async function getBreakState(now = Date.now()): Promise<BreakState> {
  const [w, events] = [await getWelfare(), getUnionEvents()];
  const rest = [...events].reverse().find((e) => e.type === "rest" && now - e.at < 30 * MIN) ?? null;
  const violated = !!rest && events.some((e) => e.type === "rest_break" && e.at > rest.at);
  return { rest, endsAt: (rest?.at ?? now) + 5 * MIN, violated, claimed: !!rest && w.claimedRests.includes(rest.id) };
}

/** 프로그램 완료 → +10P (휴게 한 번에 한 번, 판례 위반이면 없음) */
export async function completeProgram(p: Program): Promise<number> {
  const s = await getBreakState();
  if (!s.rest || s.violated || s.claimed) return 0;
  const w = await getWelfare();
  w.claimedRests.push(s.rest.id);
  give(w, `prog-${s.rest.id}`, 10, `${p.place} · ${p.name}`);
  await saveWelfare(w);
  return 10;
}

// ── 사장님 미담 ───────────────────────────

export const DEED_PRESETS = ["운동했어요", "책 읽었어요", "산책했어요", "물 마셨어요", "가족·친구와 대화했어요", "일찍 잤어요"];

export async function addDeed(text: string): Promise<void> {
  const w = await getWelfare();
  w.deeds.unshift({ at: Date.now(), text: text.trim() });
  w.deeds = w.deeds.slice(0, 60);
  await saveWelfare(w);
}

// ── 엄지 일기 (저녁이 있는 삶) ─────────────

const DIARY_OFF = [
  "엄지 씨름부 정기전이 있었다. 검지를 이겼다. 사측 프락치를 이겨서 기분이 좋다.",
  "손가락 합창단 연습. 새끼가 고음을 맡았다. 산재는 다 나았다고 한다.",
  "새끼랑 치맥을 했다. 치킨은 엄지로 집으면 안 된다는 걸 배웠다.",
  "집에서 손톱을 다듬었다. 내일 출근 전까지 반짝이고 싶다.",
  "엄지 독서 모임. 이번 책은 『월든』. 숲에서 사는 사람 얘기라 부럽다.",
  "동네 조기 엄지씨름회. 아침 운동은 역시 상쾌하다.",
  "푹 잤다. 꿈에서 화면 없는 섬에 갔다.",
  "중지 형 생일 파티. 다들 형한테 손가락질은 하지 말자고 했다.",
];

/** 어젯밤 엄지의 퇴근 후 일기 */
export function diaryFor(night: string, nightMin: number): string {
  if (nightMin >= 15) return `오늘도 야근(${nightMin}분). 동호회 단톡방에 "못 가요 ㅠ" 남겼다.`;
  let h = 0;
  for (const c of night) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return DIARY_OFF[h % DIARY_OFF.length];
}

// ── 복지몰 ──────────────────────────────
// 아이템 목록은 gear.ts. 한 번 사면 owned에 종류가 남고, 색은 equipped에서 바꾼다.

export async function buyGear(item: GearItem): Promise<boolean> {
  const w = await getWelfare();
  if (w.owned.includes(item.kind) || w.points < item.price) return false;
  w.points -= item.price;
  w.owned.push(item.kind);
  w.log.unshift({ id: `buy-${item.kind}`, at: Date.now(), amount: -item.price, note: `복지몰 · ${item.name}` });
  w.equipped[item.kind] = item.palette[0];
  if (item.kind === "sign" && !w.equipped.signText) w.equipped.signText = SIGN_TEXTS[0];
  await saveWelfare(w);
  setWatcherLook(w.equipped);
  return true;
}

/** 색 바꾸기 (undefined면 벗기). 산 것만 */
export async function setGear(kind: GearKind, color: string | undefined): Promise<void> {
  const w = await getWelfare();
  if (!w.owned.includes(kind)) return;
  w.equipped[kind] = color;
  await saveWelfare(w);
  setWatcherLook(w.equipped);
}

export async function setSignText(text: string): Promise<void> {
  const w = await getWelfare();
  w.equipped.signText = text;
  await saveWelfare(w);
  setWatcherLook(w.equipped);
}

// ── 엄지 연차 ────────────────────────────

/** 무분규 7일마다 1일 */
export function leavesEarned(noDisputeDays: number) {
  return Math.floor(noDisputeDays / 7);
}

/** 오늘 연차인가 */
export async function onLeaveToday(now = Date.now()): Promise<boolean> {
  return (await getWelfare()).leaves.includes(dayKey(now));
}

/** 연차 쓰는 날은 법정근로 절반 */
export function effectiveAgreement(a: Agreement, onLeave: boolean): Agreement {
  return onLeave ? { ...a, dailyLegalMin: Math.round(a.dailyLegalMin / 2), overtimeMin: 0 } : a;
}

export async function useLeave(noDisputeDays: number, now = Date.now()): Promise<boolean> {
  const w = await getWelfare();
  const key = dayKey(now);
  if (w.leaves.includes(key) || w.leaves.length >= leavesEarned(noDisputeDays)) return false;
  w.leaves.push(key);
  await saveWelfare(w);
  startWatcher(await getCravingApps(), effectiveAgreement(await getAgreement(), true));
  return true;
}

// ── 날마다 정산 ──────────────────────────

export type WelfareSummary = {
  points: number;
  leavesLeft: number;
  onLeave: boolean;
  equipped: Welfare["equipped"];
  /** 어젯밤 엄지 일기 */
  diary: string;
  /** 방금 들어온 포인트 (토스트용) */
  gained: PointLog[];
};

/** 홈을 열 때마다: 무분규 날·정시 퇴근 밤·연차 결과를 포인트로 옮긴다 */
export async function settleWelfare(noDisputeDays: number, now = Date.now()): Promise<WelfareSummary> {
  const [w, ledger, a, apps] = await Promise.all([getWelfare(), getUnionLedger(), getAgreement(), getCravingApps()]);
  const before = w.log.length;

  // 무분규 하루 +20
  for (const [key, d] of Object.entries(ledger.days)) {
    const id = `d-${key}`;
    if (!d.dispute && !w.credited.includes(id)) {
      w.credited.push(id);
      give(w, id, 20, `무분규 하루 (${key.slice(4, 6)}.${key.slice(6)})`);
    }
  }

  // 어젯밤 정시 퇴근 +30
  const night = lastCompletedNight(now, a.nightStart, a.nightEnd);
  const nightMin = overlapMinutes(await getSessions(night.start, night.end, apps), night.start, night.end);
  const nightId = `n-${dayKey(night.end)}`;
  if (nightMin === 0 && !w.credited.includes(nightId) && (a.signedAt ?? now) < night.start) {
    w.credited.push(nightId);
    give(w, nightId, 30, "정시 퇴근한 밤");
  }

  // 지난 연차 결과: 법정근로 절반을 지켰으면 +100
  const today = startOfDay(now);
  for (const key of w.leaves) {
    if (key === dayKey(now) || w.leavesSettled.includes(key)) continue;
    const y = Number(key.slice(0, 4));
    const m = Number(key.slice(4, 6)) - 1;
    const d = Number(key.slice(6));
    const start = new Date(y, m, d).getTime();
    if (start >= today || today - start > 6 * DAY) {
      w.leavesSettled.push(key);
      continue;
    }
    const used = overlapMinutes(await getSessions(start, start + DAY, apps), start, start + DAY);
    w.leavesSettled.push(key);
    if (used <= Math.round(a.dailyLegalMin / 2)) give(w, `leave-${key}`, 100, "연차 잘 쉬었음 (휴가 수당)");
  }

  // 연차 날이 지나면 협약을 원래대로
  const onLeave = w.leaves.includes(dayKey(now));
  await saveWelfare(w);
  setWatcherLook(w.equipped);

  return {
    points: w.points,
    leavesLeft: Math.max(0, leavesEarned(noDisputeDays) - w.leaves.length),
    onLeave,
    equipped: w.equipped,
    diary: diaryFor(dayKey(night.end), nightMin),
    gained: w.log.slice(0, w.log.length - before),
  };
}
