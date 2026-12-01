/**
 * 엄지근로기준법 (단체협약). 기본값은 "평균보다 한 단계 덜" 쓰는 기준이다.
 * 근거는 docs/adr/0006-thumb-union.md 참고.
 */

export type Agreement = {
  /** 제1조 법정근로: 갈망 앱 하루 분 */
  dailyLegalMin: number;
  /** 제1조 연장근로 한도 (분) */
  overtimeMin: number;
  /** 제2조 휴게: 연속 몇 분에 요구서 */
  restMin: number;
  /** 투쟁 간격: 묵살 후 몇 분마다 한 단계씩 */
  stepMin: number;
  /** 제3조 야간근로 시작·끝 "HH:mm" */
  nightStart: string;
  nightEnd: string;
  /** 제5조 무단 호출: 하루 잠금 해제 횟수 */
  unlockLimit: number;
  /** 엄지 군단 오버레이를 띄울지 (이름은 예전 '피켓 시위'에서 남음) */
  picket: boolean;
  /** 서명 (SVG path) 과 체결 시각 */
  signature?: string;
  signedAt?: number;
};

export const DEFAULT_AGREEMENT: Agreement = {
  dailyLegalMin: 120,
  overtimeMin: 60,
  restMin: 25,
  stepMin: 10,
  nightStart: "23:00",
  nightEnd: "07:00",
  unlockLimit: 80,
  picket: true,
};

/**
 * 노조가 서명을 거부하는 선: 평균 사장님 수준.
 * (한국 성인 하루 3~5시간, 갈망 앱 2~3시간, 잠금 해제 100~200회, 숏폼 1~2시간은 금방)
 */
export const AVERAGE = {
  dailyLegalMin: 180,
  restMin: 45,
  unlockLimit: 150,
} as const;

/** 하루 상한 (법정 + 연장) */
export const dailyMax = (a: Agreement) => a.dailyLegalMin + a.overtimeMin;
/** 제4조 주간 상한 */
export const weeklyLegal = (a: Agreement) => a.dailyLegalMin * 7;
export const weeklyMax = (a: Agreement) => dailyMax(a) * 7;
/** 제6조 산재: 하루 상한보다 1시간 더 */
export const injuryMin = (a: Agreement) => dailyMax(a) + 60;

/** 투쟁 단계 시각 (세션 시작부터 분) */
export function stages(a: Agreement) {
  return {
    demand: a.restMin,
    picket: a.restMin + a.stepMin,
    strike: a.restMin + a.stepMin * 2,
    committee: a.restMin + Math.round(a.stepMin * 3.5),
  };
}

/** 2026년 최저시급 (고용노동부 고시) */
export const MIN_WAGE = 10_320;
/** 야간근로 체불액: 분 → 원 (1.5배) */
export const nightPay = (minutes: number) => Math.round((minutes / 60) * MIN_WAGE * 1.5);

export function hours(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

/** 협약서 조문 (화면과 서명 페이지에서 같이 씀) */
export function articles(a: Agreement) {
  const s = stages(a);
  return [
    { no: "제1조", name: "법정근로", text: `갈망 앱 근로는 1일 ${hours(a.dailyLegalMin)}으로 한다. 노조와 합의하면 ${hours(a.overtimeMin)}까지 연장할 수 있으며, 이를 넘으면 불법 연장근로로 보고 노조는 성명서를 발표한다.` },
    { no: "제2조", name: "휴게", text: `연속 ${a.restMin}분 근로한 엄지에게는 5분의 휴게를 보장한다. 사측이 쉬자는 요청을 무시하면 ${s.picket}분에 엄지 군단이 몰려가 "멈춰!"를 외치고, ${s.strike}분·${s.committee}분에는 더 많은 엄지가 몰려간다.` },
    { no: "제3조", name: "야간근로", text: `${a.nightStart}부터 ${a.nightEnd}까지의 근로는 야간근로로 하며, 최저시급(${MIN_WAGE.toLocaleString("ko-KR")}원)의 1.5배를 명세서에 기록한다.` },
    { no: "제4조", name: "주간 상한", text: `1주 법정근로는 ${hours(weeklyLegal(a))}, 연장을 포함한 상한은 ${hours(weeklyMax(a))}로 한다. 넘으면 손목노동청이 근로감독을 나온다.` },
    { no: "제5조", name: "무단 호출", text: `하루 ${a.unlockLimit}회를 넘는 잠금 해제는 엄지 무단 호출로 본다.` },
    { no: "제6조", name: "산재", text: `하루 근로가 ${hours(injuryMin(a))}을 넘으면 폰을 받치던 새끼손가락의 산재 신청을 받아들인다.` },
    { no: "부칙", name: "", text: "모든 조항은 단체교섭으로 바꿀 수 있다. 다만 노조는 평균 사장님 수준보다 나쁜 조건에는 서명하지 않는다." },
  ];
}
