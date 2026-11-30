import AsyncStorage from "@react-native-async-storage/async-storage";
import { type Agreement, DEFAULT_AGREEMENT } from "./law";

// 폰 안에만 저장하는 값들. (서버 연동은 백엔드 주차에)
const KEYS = {
  onboarded: "onboarded",
  cravingApps: "cravingApps",
  agreement: "agreement",
  ledger: "unionLedger",
} as const;

/**
 * 노사 기록장. 사건 기록(네이티브)은 35일만 남으므로,
 * 하루가 끝나면 그날의 판정을 여기에 옮겨 적는다.
 */
export type UnionLedger = {
  /** "yyyyMMdd" → 그날 분규가 있었나 */
  days: Record<string, { dispute: boolean; rests: number; nightMin: number }>;
  /** 처리한 사건 id (같은 사건을 두 번 세지 않게) */
  seen: string[];
};

export async function isOnboarded(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEYS.onboarded)) === "true";
}

export async function setOnboarded(done: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.onboarded, String(done));
}

/** 갈망 앱(엄지를 혹사시키는 사업장) 패키지 이름 목록 */
export async function getCravingApps(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(KEYS.cravingApps);
  return raw ? (JSON.parse(raw) as string[]) : [];
}

export async function saveCravingApps(packages: string[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.cravingApps, JSON.stringify(packages));
}

export async function getAgreement(): Promise<Agreement> {
  const raw = await AsyncStorage.getItem(KEYS.agreement);
  return raw ? { ...DEFAULT_AGREEMENT, ...(JSON.parse(raw) as Agreement) } : DEFAULT_AGREEMENT;
}

export async function saveAgreement(a: Agreement): Promise<void> {
  await AsyncStorage.setItem(KEYS.agreement, JSON.stringify(a));
}

export async function getUnionLedger(): Promise<UnionLedger> {
  const raw = await AsyncStorage.getItem(KEYS.ledger);
  return raw ? (JSON.parse(raw) as UnionLedger) : { days: {}, seen: [] };
}

export async function saveUnionLedger(l: UnionLedger): Promise<void> {
  await AsyncStorage.setItem(KEYS.ledger, JSON.stringify(l));
}

/** 개발용: 처음부터 다시 */
export async function resetAll(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}
