import type { ReactNode } from "react";
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { colors, fonts } from "@/theme/colors";

/** 현수막 글꼴 제목 */
export function Title({ children, size = 30, color = colors.text, style }: { children: ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ fontFamily: fonts.display, fontSize: size, lineHeight: size * 1.22, color }, style]}>{children}</Text>;
}

/** 서류 카드 */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** 위원장 말풍선 (꼬리는 왼쪽) */
export function Quote({ children, who = "김엄지 위원장" }: { children: ReactNode; who?: string }) {
  return (
    <View style={styles.quoteWrap}>
      <View style={styles.tail} />
      <View style={styles.quote}>
        <Text style={styles.who}>{who}</Text>
        <Text style={styles.quoteText}>{children}</Text>
      </View>
    </View>
  );
}

/** 빨간 현수막 띠 */
export function Banner({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <View style={styles.banner}>
      <Text style={styles.bannerText}>{children}</Text>
      {sub ? <Text style={styles.bannerSub}>{sub}</Text> : null}
    </View>
  );
}

/** 도장 */
export function Stamp({ children, color = colors.brand }: { children: ReactNode; color?: string }) {
  return (
    <View style={[styles.stamp, { borderColor: color }]}>
      <Text style={[styles.stampText, { color }]}>{children}</Text>
    </View>
  );
}

/** 한 줄 (왼쪽 이름, 오른쪽 값) */
export function Row({ k, v, bold = false }: { k: string; v: string; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowK}>{k}</Text>
      <Text style={[styles.rowV, bold && styles.rowBold]}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.paper, borderRadius: 14, padding: 16, gap: 8, borderWidth: 1, borderColor: colors.line },
  quoteWrap: { flex: 1, flexDirection: "row", alignItems: "center" },
  tail: {
    width: 14,
    height: 14,
    backgroundColor: colors.surface,
    borderLeftWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: colors.line,
    transform: [{ rotate: "45deg" }],
    marginRight: -8,
    zIndex: 1,
  },
  quote: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1.5, borderColor: colors.line, padding: 12, gap: 2 },
  who: { color: colors.brand, fontSize: 12, fontWeight: "800" },
  quoteText: { color: colors.text, fontSize: 15, lineHeight: 22 },
  banner: { backgroundColor: colors.brand, borderRadius: 6, paddingVertical: 10, paddingHorizontal: 14, alignItems: "center" },
  bannerText: { fontFamily: fonts.display, color: "#fff", fontSize: 22, textAlign: "center" },
  bannerSub: { color: "#fff", fontSize: 12, fontWeight: "700", opacity: 0.9, marginTop: 2 },
  stamp: { borderWidth: 2.5, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, transform: [{ rotate: "-8deg" }], alignSelf: "flex-start" },
  stampText: { fontFamily: fonts.display, fontSize: 15 },
  row: { flexDirection: "row", gap: 10, paddingVertical: 3 },
  rowK: { width: 78, color: colors.sub, fontSize: 14 },
  rowV: { flex: 1, color: colors.text, fontSize: 14, fontWeight: "600" },
  rowBold: { color: colors.brand, fontWeight: "900" },
});
