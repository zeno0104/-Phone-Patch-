// 앱 전체에서 쓰는 색 (v4 엄지노동조합). 화면마다 색 코드를 직접 쓰지 말고 여기서 가져온다.
export const colors = {
  bg: "#FFFFFF", // 화면 배경
  paper: "#FBF7F6", // 서류 배경
  surface: "#FFFFFF",
  line: "#E8DFDC", // 테두리
  text: "#1C1716", // 기본 글자
  sub: "#6D5F5B", // 보조 글자
  brand: "#D7261E", // 투쟁 빨강 (주 버튼, 현수막)
  brandDark: "#8F150F", // 버튼 아래 띠
  brandBg: "#FDECEA",
  onBrand: "#FFFFFF",
  yellow: "#FFD400", // 안전 노랑 (현판 테두리)
  yellowBg: "#FFF7CC",
  board: "#1F3D2B", // 무분규 현판 초록
  ok: "#1E8E5A", // 협약 준수
  okBg: "#E3F4EA",
  night: "#3B3F8F",
  nightBg: "#ECEDFF",
} as const;

/** 현수막 글꼴 (Black Han Sans). _layout.tsx에서 불러온다 */
export const fonts = {
  display: "BlackHanSans_400Regular",
} as const;
