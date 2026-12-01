import AsyncStorage from "@react-native-async-storage/async-storage";
import { ApiError, logoutRemote, updateBossName } from "./api";
import { setWatcherBoss } from "./usage";

/**
 * 사장(나) 프로필. 사장님 이름은 폰에 저장되고, 가입했다면 서버에도 같이 저장된다.
 * 화면 문구에서 바로 쓸 수 있게 앱을 켤 때 한 번 읽어 메모리에 둔다 (`_layout.tsx`).
 */

const KEY = "profile";

export type Profile = {
  bossName: string;
  /** 가입·로그인했으면 있음 */
  email?: string;
  token?: string;
};

let cache: Profile = { bossName: "" };

export async function loadProfile(): Promise<Profile> {
  const raw = await AsyncStorage.getItem(KEY);
  const saved = raw ? (JSON.parse(raw) as Partial<Profile>) : {};
  cache = { ...saved, bossName: saved.bossName ?? "" };
  setWatcherBoss(cache.bossName);
  return cache;
}

export function profileNow(): Profile {
  return cache;
}

/** "김철수 사장님" (이름이 없으면 "사장님") */
export function bossTitle(): string {
  return cache.bossName ? `${cache.bossName} 사장님` : "사장님";
}

export async function saveProfile(p: Partial<Profile>): Promise<Profile> {
  cache = { ...cache, ...p };
  await AsyncStorage.setItem(KEY, JSON.stringify(cache));
  setWatcherBoss(cache.bossName);
  return cache;
}

/** 이름 바꾸기: 폰에 먼저 저장하고, 로그인 중이면 서버에도 반영. 서버 실패는 메시지로 돌려준다 */
export async function renameBoss(name: string): Promise<string | null> {
  await saveProfile({ bossName: name });
  if (!cache.token) return null;
  try {
    await updateBossName(cache.token, name);
    return null;
  } catch (e) {
    return e instanceof ApiError ? `폰에는 저장했어요. 서버 반영은 실패: ${e.message}` : "폰에는 저장했어요. 서버 반영은 실패했어요.";
  }
}

export async function logout(): Promise<void> {
  const token = cache.token;
  await saveProfile({ email: undefined, token: undefined });
  if (token) logoutRemote(token).catch(() => {});
}

export async function resetProfile(): Promise<void> {
  cache = { bossName: "" };
  await AsyncStorage.removeItem(KEY);
}
