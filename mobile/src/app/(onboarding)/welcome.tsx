import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Thumb } from "@/components/Thumb";
import { Banner, Card, Stamp, Title } from "@/components/ui";
import { colors } from "@/theme/colors";

/** ① 노조 결성 통보서 */
export default function Welcome() {
  return (
    <Screen scroll footer={<PrimaryButton title="통보서 수령하기" onPress={() => router.push("/permission")} />}>
      <Banner sub="전국엄지노동조합 결성 기념">엄지에게 휴식을 보장하라!</Banner>

      <View style={styles.hero}>
        <Thumb mood="shout" band="위원장" size={120} />
        <Thumb mood="calm" sign="단결 투쟁" size={96} />
        <Thumb mood="shout" sign="휴게 보장" size={96} />
      </View>

      <Card>
        <Text style={styles.small}>수신: (주)내손안의폰 대표이사 귀하</Text>
        <Title size={26}>노동조합 결성 통보서</Title>
        <Text style={styles.body}>
          귀사의 엄지 근로자 일동은 하루 수백 번의 호출과 끝없는 스크롤 속에서 휴게 없이 일해 왔습니다.{"\n\n"}
          이에 우리는 전국엄지노동조합을 결성하였음을 통보하며, 엄지근로기준법에 따른 단체교섭을 요구합니다.{"\n\n"}
          단, 우리는 사장님의 폰을 빼앗지 않습니다. 협약을 지키는 동안 노조는 조용히 있겠습니다.
        </Text>
        <View style={styles.sign}>
          <Text style={styles.small}>2026. 11. 30.</Text>
          <Text style={styles.from}>전국엄지노동조합 위원장 김엄지</Text>
          <Stamp>엄노</Stamp>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", justifyContent: "center", alignItems: "flex-end", gap: 4 },
  small: { color: colors.sub, fontSize: 13 },
  body: { color: colors.text, fontSize: 15, lineHeight: 23 },
  sign: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" },
  from: { color: colors.text, fontWeight: "800" },
});
