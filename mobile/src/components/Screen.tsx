import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";

type Props = {
  /** 오른쪽 위 단계 표시 (예: "1 / 3") */
  step?: string;
  /** 가운데 내용 */
  children: ReactNode;
  /** 화면 맨 아래에 붙는 버튼 영역 */
  footer?: ReactNode;
  /** true면 내용을 세로 가운데 정렬 (시작 화면용) */
  center?: boolean;
  /** true면 내용이 길 때 스크롤 */
  scroll?: boolean;
  bg?: string;
  /** 아래 탭 메뉴 안의 화면이면 true (아래 안전 영역은 탭 바가 맡는다) */
  tab?: boolean;
  /** 화면 위에 겹쳐 그릴 것 (엄지 군단 같은 연출) */
  overlay?: ReactNode;
};

/**
 * 모든 화면의 공통 틀: 배경, 안전 영역(상태바·제스처 바 피하기), 아래 버튼 자리.
 * 구조는 "위쪽 내용이 flex: 1로 남는 공간을 차지 → 버튼은 바닥으로" 패턴.
 */
export function Screen({ step, children, footer, center = false, scroll = false, bg = colors.bg, tab = false, overlay }: Props) {
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={tab ? ["top"] : ["top", "bottom"]}>
      {step ? <Text style={styles.step}>{step}</Text> : null}
      {scroll ? (
        <ScrollView style={styles.flex} contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.body, center && styles.center]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
      {overlay}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: 22 },
  flex: { flex: 1 },
  step: { color: colors.sub, textAlign: "right", marginTop: 12, fontSize: 13, fontWeight: "700" },
  body: { flex: 1, gap: 18, paddingTop: 16 },
  scrollBody: { gap: 16, paddingTop: 16, paddingBottom: 24 },
  center: { justifyContent: "center", paddingTop: 0 },
  footer: { gap: 10, paddingBottom: 16, paddingTop: 8 },
});
