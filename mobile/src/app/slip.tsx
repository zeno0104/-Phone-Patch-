import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { ThumbArt } from "@/components/Thumb";
import { ShareCard } from "@/components/ShareCard";
import { Stamp, Title } from "@/components/ui";
import { MIN_WAGE } from "@/lib/law";
import { type NightSlip, loadNightSlip } from "@/lib/union";
import { formatMinutes } from "@/lib/usage";
import { colors, fonts } from "@/theme/colors";

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

/** 야간근로 명세서: 어젯밤 야간근로와 체불액 */
export default function Slip() {
  const [s, setS] = useState<NightSlip | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadNightSlip().then(setS).catch(() => setS(null));
    }, []),
  );

  return (
    <Screen scroll footer={<PrimaryButton title="닫기" variant="ghost" onPress={() => router.back()} />}>
      <Title>야간근로 명세서</Title>
      {!s ? (
        <ActivityIndicator color={colors.brand} />
      ) : (
        <ShareCard label="명세서 이미지로 공유">
        <View style={styles.paper}>
          <Text style={styles.head}>전국엄지노동조합</Text>
          <Text style={styles.meta}>
            {s.date} · 야간근로 {s.range}
          </Text>
          <View style={styles.dash} />
          {s.rows.length === 0 ? (
            <Text style={styles.none}>야간근로 없음 · 정시 퇴근</Text>
          ) : (
            s.rows.map((r, i) => <Line key={i} k={`${r.at}  ${r.label}`} v={formatMinutes(r.minutes)} />)
          )}
          <View style={styles.dash} />
          <Line k="야간근로 합계" v={formatMinutes(s.minutes)} />
          <Line k={`야간수당 (최저시급 ${MIN_WAGE.toLocaleString("ko-KR")}원 × 1.5)`} v={won(s.pay)} />
          <Line k="사측 체불액" v={won(s.pay)} red />
          <View style={styles.dash} />
          <View style={styles.quote}>
            <ThumbArt mood={s.mood} band="위원장" size={48} />
            <Text style={styles.quoteText}>{s.quote}</Text>
          </View>
          <View style={styles.stampRow}>
            <Stamp color={s.pay === 0 ? colors.ok : colors.brand}>{s.pay === 0 ? "정시 퇴근" : "체불"}</Stamp>
          </View>
          <Text style={styles.foot}>체불액은 명세서에만 찍히는 숫자예요. 진짜 돈은 오가지 않아요.</Text>
        </View>
        </ShareCard>
      )}
    </Screen>
  );
}

function Line({ k, v, red = false }: { k: string; v: string; red?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={[styles.k, red && styles.red]} numberOfLines={1}>{k}</Text>
      <Text style={[styles.v, red && styles.red]}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 6, padding: 18, gap: 6 },
  head: { fontFamily: fonts.display, fontSize: 22, textAlign: "center", color: colors.text },
  meta: { textAlign: "center", color: colors.sub, fontSize: 13 },
  dash: { borderBottomWidth: 1.5, borderStyle: "dashed", borderColor: colors.line, marginVertical: 6 },
  none: { color: colors.ok, fontWeight: "800", textAlign: "center", paddingVertical: 6 },
  line: { flexDirection: "row", gap: 10 },
  k: { flex: 1, color: colors.text, fontSize: 14, fontVariant: ["tabular-nums"] },
  v: { color: colors.text, fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] },
  red: { color: colors.brand, fontWeight: "900" },
  quote: { flexDirection: "row", gap: 10, alignItems: "center" },
  quoteText: { flex: 1, color: colors.text, lineHeight: 21 },
  stampRow: { alignItems: "flex-end" },
  foot: { color: colors.sub, fontSize: 12, textAlign: "center", marginTop: 4 },
});
