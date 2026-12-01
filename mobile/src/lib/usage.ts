import { PermissionsAndroid, Platform } from "react-native";
import UsageStats, { type NativeSession, type UnionEvent, type WatchConfigJson } from "../../modules/usage-stats";
import type { Look } from "./gear";
import { type Agreement, dailyMax, stages } from "./law";

/**
 * 사용 기록·감시 서비스 창구. 실제 일은 Kotlin 모듈(`modules/usage-stats`)이 한다.
 * 화면 코드는 이 파일만 부르고, 네이티브 모듈을 직접 부르지 않는다.
 */

export type AppUsage = {
  packageName: string;
  label: string;
  /** 최근 7일 하루 평균 분. -1이면 기록 없음 */
  avgMinPerDay: number;
};

export type Session = NativeSession;
export type { UnionEvent };

const isAndroid = Platform.OS === "android";

export async function hasUsagePermission(): Promise<boolean> {
  return isAndroid && UsageStats.hasUsagePermission();
}

export async function openUsageSettings(): Promise<void> {
  if (isAndroid) UsageStats.openUsageSettings();
}

export function canDrawOverlays(): boolean {
  return isAndroid && UsageStats.canDrawOverlays();
}

export function openOverlaySettings(): void {
  if (isAndroid) UsageStats.openOverlaySettings();
}

export async function getRecentAppUsage(): Promise<AppUsage[]> {
  if (!isAndroid) return [];
  const days = 7;
  const list = await UsageStats.getRecentAppUsage(days);
  return list.map((a) => ({ packageName: a.packageName, label: a.label, avgMinPerDay: Math.round(a.totalMinutes / days) }));
}

export async function getSessions(from: number, to: number, apps: string[]): Promise<Session[]> {
  if (!isAndroid || apps.length === 0) return [];
  return UsageStats.getSessions(from, to, apps);
}

export function getAppLabels(pkgs: string[]): Record<string, string> {
  if (!isAndroid || pkgs.length === 0) return {};
  return UsageStats.getAppLabels(pkgs);
}

export async function getUnlockCount(from: number, to: number): Promise<number> {
  return isAndroid ? UsageStats.getUnlockCount(from, to) : 0;
}

export function getUnionEvents(): UnionEvent[] {
  return isAndroid ? UsageStats.getUnionEvents() : [];
}

// 오버레이 엄지들이 입을 옷과 부를 사장님 이름. welfare.ts·profile.ts가 읽거나 바꿀 때 채운다
let watcherLook: Look = {};
let watcherBoss = "";
let lastApps: string[] | null = null;
let lastAgreement: Agreement | null = null;

export function setWatcherLook(look: Look): void {
  watcherLook = look;
  resend();
}

export function setWatcherBoss(name: string): void {
  watcherBoss = name;
  resend();
}

/** 옷이나 이름이 바뀌면, 이미 켜 둔 감시 서비스에 다시 알려준다 */
function resend() {
  if (lastApps && lastAgreement) startWatcher(lastApps, lastAgreement);
}

/** 협약을 감시 서비스에 전달하고 켠다 (협약이 바뀌면 다시 부른다) */
export function startWatcher(apps: string[], a: Agreement): void {
  if (!isAndroid) return;
  lastApps = apps;
  lastAgreement = a;
  const s = stages(a);
  const cfg: WatchConfigJson = {
    apps,
    restMin: s.demand,
    picketMin: s.picket,
    strikeMin: s.strike,
    committeeMin: s.committee,
    nightStart: a.nightStart,
    nightEnd: a.nightEnd,
    dailyLegalMin: a.dailyLegalMin,
    dailyMaxMin: dailyMax(a),
    picket: a.picket,
    look: watcherLook,
    boss: watcherBoss,
  };
  UsageStats.startWatcher(JSON.stringify(cfg));
}

/** 지금 바로 다른 앱 위로 엄지 군단을 띄워 본다 (설정 → 미리보기) */
export function previewSwarmOverlay(): void {
  if (isAndroid) UsageStats.previewSwarm(JSON.stringify(watcherLook), watcherBoss);
}

export function stopWatcher(): void {
  if (isAndroid) UsageStats.stopWatcher();
}

export function isWatcherRunning(): boolean {
  return isAndroid && UsageStats.isWatcherRunning();
}

/** 알림의 '휴게 수락'으로 휴게실이 열렸을 때 휴게 기록 */
export function recordRest(): void {
  if (isAndroid) UsageStats.recordRest();
}

/** 알림 권한 (안드로이드 13+). 오버레이를 못 쓸 때 요구서를 알림으로 보낸다 */
export async function hasNotificationPermission(): Promise<boolean> {
  if (!isAndroid || Number(Platform.Version) < 33) return true;
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isAndroid || Number(Platform.Version) < 33) return true;
  const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  return r === PermissionsAndroid.RESULTS.GRANTED;
}

/** 112 → "1시간 52분" */
export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}
