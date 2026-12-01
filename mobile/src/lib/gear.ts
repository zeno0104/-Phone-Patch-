/**
 * 엄지 꾸미기 아이템 (복지몰).
 * 한 번 사면 계속 내 것이고, 색은 팔레트에서 언제든 무료로 바꾼다.
 * 같은 값이 Kotlin ThumbView로도 넘어가서, 다른 앱 위로 몰려오는 엄지들도 같은 옷을 입는다.
 */

export type GearKind = "band" | "hat" | "vest" | "badge" | "sign" | "board";

/** 지금 입고 있는 것: 종류 → 색("#RRGGBB"). 없으면 안 입음 */
export type Look = Partial<Record<GearKind, string>> & {
  /** 피켓 글자 */
  signText?: string;
};

export type GearItem = {
  kind: GearKind;
  name: string;
  price: number;
  desc: string;
  palette: readonly string[];
};

export const GEAR_COLORS = [
  "#D7261E", // 빨강
  "#F97316", // 주황
  "#FFD400", // 노랑
  "#1E8E5A", // 초록
  "#2563EB", // 파랑
  "#3B3F8F", // 남색
  "#EC4899", // 분홍
  "#1C1716", // 검정
  "#FFFFFF", // 하양
] as const;

export const BOARD_COLORS = ["#1F3D2B", "#1B2340", "#6B4226", "#7A1712", "#1C1716", "#2563EB", "#5B21B6"] as const;

export const SIGN_TEXTS = ["멈춰!", "휴게 보장", "엄지도 사람", "칼퇴 보장", "투쟁!", "쉬고 싶다", "단결"] as const;

export const SHOP: GearItem[] = [
  { kind: "band", name: "머리띠", price: 200, desc: "투쟁의 기본", palette: GEAR_COLORS },
  { kind: "hat", name: "모자", price: 300, desc: "현장 엄지의 상징", palette: GEAR_COLORS },
  { kind: "sign", name: "피켓", price: 250, desc: "글자도 고를 수 있어요", palette: GEAR_COLORS },
  { kind: "vest", name: "조끼", price: 400, desc: "형광 띠 달린 투쟁 조끼", palette: GEAR_COLORS },
  { kind: "badge", name: "뱃지", price: 500, desc: "가슴에 다는 조합원 뱃지", palette: GEAR_COLORS },
  { kind: "board", name: "현판 색칠", price: 600, desc: "사무실 무분규 현판 색", palette: BOARD_COLORS },
];

export const COLOR_NAMES: Record<string, string> = {
  "#D7261E": "빨강",
  "#F97316": "주황",
  "#FFD400": "노랑",
  "#1E8E5A": "초록",
  "#2563EB": "파랑",
  "#3B3F8F": "남색",
  "#EC4899": "분홍",
  "#1C1716": "검정",
  "#FFFFFF": "하양",
  "#1F3D2B": "숲",
  "#1B2340": "밤하늘",
  "#6B4226": "원목",
  "#7A1712": "와인",
  "#5B21B6": "보라",
};

/** 밝은 색 위에는 진한 글자, 어두운 색 위에는 흰 글자 */
export function isLight(hex: string): boolean {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
}

/** 그림자용 진한 색 */
export function darker(hex: string, k = 0.72): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const f = (v: number) => Math.round(v * k).toString(16).padStart(2, "0");
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}
