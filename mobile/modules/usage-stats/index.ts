import { requireNativeModule } from "expo-modules-core";

/** 최근 며칠 동안의 앱별 사용 시간 */
export type NativeAppUsage = {
  packageName: string;
  label: string;
  totalMinutes: number;
};

/** 갈망 앱 연속 사용 한 덩어리 (시각은 밀리초) */
export type NativeSession = {
  start: number;
  end: number;
  ongoing: boolean;
  apps: string[];
};

/** 노조 사건 기록 */
export type UnionEventType =
  | "rest" // 휴게 수락
  | "ignore" // 요구서 묵살
  | "night_off" // 야간근로: 엄지 퇴근
  | "night_force" // 야간근로: 야근 강행
  | "overtime_off" // 연장근로: 오늘은 퇴근
  | "overtime_ok" // 연장근로 동의
  | "picket" // 피켓 시위
  | "strike" // 총파업
  | "committee" // 노동위원회 출석 요구
  | "statement" // 불법 연장근로 성명서
  | "rest_break"; // 휴게 5분 안에 갈망 앱으로 돌아옴 (판례 패러디)

export type UnionEvent = {
  id: string;
  type: UnionEventType;
  at: number;
  app: string | null;
};

/** 감시 서비스가 쓰는 협약 숫자 (Kotlin WatchConfig.fromJson과 같은 이름) */
export type WatchConfigJson = {
  apps: string[];
  restMin: number;
  picketMin: number;
  strikeMin: number;
  committeeMin: number;
  nightStart: string;
  nightEnd: string;
  dailyLegalMin: number;
  dailyMaxMin: number;
  picket: boolean;
};

type UsageStatsNative = {
  hasUsagePermission(): boolean;
  openUsageSettings(): void;
  canDrawOverlays(): boolean;
  openOverlaySettings(): void;
  getRecentAppUsage(days: number): Promise<NativeAppUsage[]>;
  getSessions(from: number, to: number, apps: string[]): Promise<NativeSession[]>;
  getAppLabels(pkgs: string[]): Record<string, string>;
  getUnlockCount(from: number, to: number): Promise<number>;
  startWatcher(configJson: string): void;
  stopWatcher(): void;
  isWatcherRunning(): boolean;
  recordRest(): void;
  getUnionEvents(): UnionEvent[];
};

export default requireNativeModule<UsageStatsNative>("UsageStats");
