import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Stamp } from "@/components/ui";
import { type Agreement, articles } from "@/lib/law";
import { colors, fonts } from "@/theme/colors";

/** 단체협약서 본문 (서명 화면과 협약서 보기 화면에서 같이 씀) */
export function AgreementDoc({ a, signature }: { a: Agreement; signature?: string }) {
  const date = new Date(a.signedAt ?? Date.now());
  return (
    <View style={styles.paper}>
      <Text style={styles.title}>단체협약서</Text>
      <Text style={styles.parties}>전국엄지노동조합 ↔ (주)내손안의폰</Text>
      <Text style={styles.law}>「엄지근로기준법」</Text>
      {articles(a).map((x) => (
        <View key={x.no} style={styles.article}>
          <Text style={styles.no}>
            {x.no}
            {x.name ? ` (${x.name})` : ""}
          </Text>
          <Text style={styles.text}>{x.text}</Text>
        </View>
      ))}
      <Text style={styles.date}>
        {date.getFullYear()}. {date.getMonth() + 1}. {date.getDate()}.
      </Text>
      <View style={styles.signs}>
        <View style={styles.party}>
          <Text style={styles.who}>노조 위원장 김엄지</Text>
          <Stamp>엄노</Stamp>
        </View>
        <View style={styles.party}>
          <Text style={styles.who}>대표이사 (인)</Text>
          {signature ? (
            <Svg width={110} height={44} viewBox="0 0 320 130">
              <Path d={signature} stroke={colors.text} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 6, padding: 18, gap: 8 },
  title: { fontFamily: fonts.display, fontSize: 28, textAlign: "center", color: colors.text },
  parties: { textAlign: "center", color: colors.sub, fontSize: 13 },
  law: { textAlign: "center", color: colors.brand, fontWeight: "800" },
  article: { gap: 2 },
  no: { fontWeight: "900", color: colors.text },
  text: { color: colors.text, lineHeight: 21, fontSize: 14 },
  date: { textAlign: "center", color: colors.sub, marginTop: 6 },
  signs: { flexDirection: "row", justifyContent: "space-between", gap: 10, flexWrap: "wrap" },
  party: { flexDirection: "row", alignItems: "center", gap: 6 },
  who: { color: colors.text, fontWeight: "700", fontSize: 13 },
});
