import type { ThumbMood } from "@/components/Thumb";
import { type Agreement, dailyMax, hours, injuryMin, nightPay, weeklyMax } from "./law";
import { bossTitle } from "./profile";
import { getAgreement, getCravingApps, getUnionLedger, saveUnionLedger } from "./storage";
import { DAY, HOUR, dayKey, hhmm, isNight, lastCompletedNight, monthDay, overlapMinutes, startOfDay, startOfWeek } from "./time";
import { type UnionEvent, getAppLabels, getSessions, getUnionEvents, getUnlockCount } from "./usage";

/**
 * 노조 사무실 장부. 네이티브 사건 기록 + 사용 기록으로 홈 화면 값을 만든다.
 * 원칙: 아무것도 깎지 않는다. 무분규 일수는 누적이라 하루 파업이 나도 0이 되지 않는다.
 */

const DISPUTE: UnionEvent["type"][] = ["strike", "committee", "statement"];
const AGREED: UnionEvent["type"][] = ["rest", "night_off", "overtime_off"];

export type Alert = { key: string; tag: string; title: string; body: string; mood: ThumbMood };

export type Office = {
  agreement: Agreement;
  todayMin: number;
  weekMin: number;
  unlocksToday: number;
  noDisputeDays: number;
  agreementsTotal: number;
  restsToday: number;
  disputeToday: boolean;
  night: boolean;
  mood: ThumbMood;
  quote: string;
  alerts: Alert[];
};

const sameDay = (t: number, day: number) => t >= day && t < day + DAY;

/** 끝난 날들을 장부에 옮겨 적는다 (사건 기록은 35일만 남으니까) */
async function settleDays(events: UnionEvent[], signedAt: number, now: number) {
  const ledger = await getUnionLedger();
  const today = startOfDay(now);
  const first = Math.max(startOfDay(signedAt), today - 34 * DAY);
  for (let d = first; d < today; d += DAY) {
    const key = dayKey(d);
    if (ledger.days[key]) continue;
    const of = events.filter((e) => sameDay(e.at, d));
    ledger.days[key] = {
      dispute: of.some((e) => DISPUTE.includes(e.type)),
      rests: of.filter((e) => AGREED.includes(e.type)).length,
      nightMin: 0,
    };
  }
  await saveUnionLedger(ledger);
  return ledger;
}

export async function loadOffice(now = Date.now()): Promise<Office> {
  const [a, apps] = await Promise.all([getAgreement(), getCravingApps()]);
  const events = getUnionEvents();
  const ledger = await settleDays(events, a.signedAt ?? now, now);

  const today = startOfDay(now);
  const week = startOfWeek(now);
  const [todaySessions, weekSessions, unlocksToday] = await Promise.all([
    getSessions(today, now, apps),
    getSessions(week, now, apps),
    getUnlockCount(today, now),
  ]);
  const todayMin = overlapMinutes(todaySessions, today, now);
  const weekMin = overlapMinutes(weekSessions, week, now);

  const todayEvents = events.filter((e) => e.at >= today);
  const has = (t: UnionEvent["type"]) => todayEvents.some((e) => e.type === t);
  const restsToday = todayEvents.filter((e) => AGREED.includes(e.type)).length;
  const disputeToday = todayEvents.some((e) => DISPUTE.includes(e.type));
  const past = Object.values(ledger.days);
  const noDisputeDays = past.filter((d) => !d.dispute).length;
  const agreementsTotal = past.reduce((s, d) => s + d.rests, 0) + restsToday;
  const night = isNight(now, a.nightStart, a.nightEnd);

  // 위원장 표정과 한마디
  const lastRest = [...todayEvents].reverse().find((e) => AGREED.includes(e.type));
  const lastDispute = [...todayEvents].reverse().find((e) => DISPUTE.includes(e.type));
  let mood: ThumbMood = "calm";
  let quote: string;
  if (lastRest && lastDispute && lastRest.at > lastDispute.at && now - lastRest.at < HOUR) {
    mood = "cry";
    quote = `극적 타결! 몰려갔던 엄지들이 드디어 쉬는 시간을 받았습니다, ${bossTitle()}…!`;
  } else if (has("committee") || has("strike")) {
    mood = "shout";
    quote = `${bossTitle()}, 오늘 엄지들이 몰려간 건 다 이유가 있습니다. 쉬는 시간을 지켜 주십시오!`;
  } else if (has("statement")) {
    mood = "shout";
    quote = "오늘 한도를 넘으셔서 노조가 성명서를 발표했습니다.";
  } else if (lastRest && now - lastRest.at < HOUR) {
    mood = "cry";
    quote = `휴게 보장, 감사합니다 ${bossTitle()}…! 이게 노사 화합입니다.`;
  } else if (night) {
    quote = `지금은 야간근로 시간입니다. 엄지 퇴근 부탁드립니다. (${a.nightStart}~${a.nightEnd})`;
  } else if (todayMin >= a.dailyLegalMin) {
    mood = "shout";
    quote = `오늘 기본 시간 ${hours(a.dailyLegalMin)}을 다 쓰셨습니다. 연장은 ${hours(a.overtimeMin)}까지입니다.`;
  } else {
    quote = `오늘도 규칙을 지켜 주셔서 감사합니다. 남은 시간은 ${hours(a.dailyLegalMin - todayMin)}입니다.`;
  }

  // 사무실 게시판
  const alerts: Alert[] = [];
  if (has("statement") || todayMin > dailyMax(a)) {
    alerts.push({
      key: "statement",
      tag: "성명서",
      title: "사측은 불법 연장근로를 즉각 중단하라",
      body: `오늘 엄지는 ${hours(todayMin)} 동안 일했다. 협약상 상한 ${hours(dailyMax(a))}을 넘긴 명백한 불법 연장근로다. 전국엄지노동조합은 사측의 각성을 촉구한다.`,
      mood: "shout",
    });
  }
  if (todayMin > injuryMin(a)) {
    alerts.push({
      key: "injury",
      tag: "산재 신청",
      title: "새끼손가락 근로자, 폰 받치다 저림 호소",
      body: `오늘 ${hours(todayMin)} 동안 폰 무게를 홀로 견딘 새끼손가락이 산재를 신청했습니다. 사측의 성실한 보상(폰 내려놓기)을 요구합니다.`,
      mood: "hurt",
    });
  }
  if (unlocksToday > a.unlockLimit) {
    alerts.push({
      key: "unlock",
      tag: "항의",
      title: `엄지 무단 호출 ${unlocksToday}회`,
      body: `협약상 하루 ${a.unlockLimit}회를 넘었습니다. 용건 없이 부르지 말아 주십시오.`,
      mood: "shout",
    });
  }
  const yesterday = today - DAY;
  const committee = events.find((e) => e.type === "committee" && sameDay(e.at, yesterday));
  if (committee) {
    alerts.push({
      key: "committee",
      tag: "판정문",
      title: `엄지노동위원회 ${monthDay(yesterday)} 판정`,
      body: `사측이 ${hhmm(committee.at)}경 엄지의 휴게 요구를 묵살하고 근로를 계속시킨 사실이 인정된다. 사측은 오늘 엄지에게 5분 휴게를 3회 이상 보장하라.`,
      mood: "calm",
    });
  }
  if (weekMin > weeklyMax(a)) {
    alerts.push({
      key: "inspection",
      tag: "근로감독",
      title: "손목노동청 근로감독 예고",
      body: `이번 주 엄지 근로가 ${hours(weekMin)}으로 주간 상한 ${hours(weeklyMax(a))}을 넘었습니다. 근로감독관 손목이 방문 예정입니다.`,
      mood: "sly",
    });
  }

  return { agreement: a, todayMin, weekMin, unlocksToday, noDisputeDays, agreementsTotal, restsToday, disputeToday, night, mood, quote, alerts };
}

// ── 야간근로 명세서 ─────────────────────────

export type SlipRow = { at: string; label: string; minutes: number };

export type NightSlip = {
  date: string;
  range: string;
  rows: SlipRow[];
  minutes: number;
  pay: number;
  quote: string;
  mood: ThumbMood;
};

export async function loadNightSlip(now = Date.now()): Promise<NightSlip> {
  const [a, apps] = await Promise.all([getAgreement(), getCravingApps()]);
  const night = lastCompletedNight(now, a.nightStart, a.nightEnd);
  const sessions = await getSessions(night.start, night.end, apps);
  const labels = getAppLabels([...new Set(sessions.flatMap((s) => s.apps))]);
  const rows = sessions
    .map((s) => ({
      at: hhmm(Math.max(s.start, night.start)),
      label: s.apps.map((p) => labels[p] ?? p).join(" · "),
      minutes: overlapMinutes([s], night.start, night.end),
    }))
    .filter((r) => r.minutes > 0);
  const minutes = rows.reduce((s, r) => s + r.minutes, 0);

  let quote: string;
  let mood: ThumbMood;
  if (minutes === 0) {
    quote = `어젯밤 엄지는 정시 퇴근했습니다. ${bossTitle()}, 감사합니다!`;
    mood = "cry";
  } else if (minutes < 15) {
    quote = "잠깐의 야근이 있었지만 이해하겠습니다. 오늘은 정시 퇴근 부탁드립니다.";
    mood = "calm";
  } else {
    quote = `${bossTitle()}, 새벽 ${rows[rows.length - 1]?.at ?? ""}은 너무하십니다. 체불액 지급을 요구합니다.`;
    mood = "shout";
  }
  return { date: monthDay(night.end), range: `${a.nightStart} ~ ${a.nightEnd}`, rows, minutes, pay: nightPay(minutes), quote, mood };
}
