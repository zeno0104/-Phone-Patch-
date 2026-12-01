import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, type NativeScrollEvent, type ScrollViewInstance, type NativeSyntheticEvent, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Swarm } from "@/components/Swarm";
import { Thumb } from "@/components/Thumb";
import { Banner, Stamp, Title } from "@/components/ui";
import { colors, fonts } from "@/theme/colors";

/** ① 처음 보는 사람을 위한 3장 만화: 엄지는 노동자 → 규칙 두 개 → 무시하면 우르르 */
export default function Welcome() {
  const { replay } = useLocalSearchParams<{ replay?: string }>();
  const { width } = useWindowDimensions();
  const pageW = width - 44; // Screen 좌우 여백 22씩
  const [page, setPage] = useState(0);
  const [swarm, setSwarm] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);

  // 마지막 장에 오면 엄지들이 실제로 몰려온다
  useEffect(() => {
    if (page === 2) setSwarm((n) => n + 1);
  }, [page]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / pageW));

  const next = () => {
    if (page < 2) scroller.current?.scrollTo({ x: pageW * (page + 1), animated: true });
    else if (replay) router.back();
    else router.push("/signup");
  };

  return (
    <Screen
      overlay={<Swarm play={swarm} count={12} message="(실제로는 다른 앱을 쓰는 중에 와요)" />}
      footer={
        <>
          <View style={styles.dots}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={[styles.dot, page === i && styles.dotOn]} />
            ))}
          </View>
          <PrimaryButton title={page < 2 ? "다음" : replay ? "알겠어요" : "노조와 교섭 시작하기"} onPress={next} />
          {page === 2 ? <PrimaryButton title="한 번 더 몰려오기" variant="ghost" onPress={() => setSwarm((n) => n + 1)} /> : null}
        </>
      }
    >
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        style={{ marginHorizontal: -22 }}
        contentContainerStyle={{ paddingHorizontal: 22 }}
        snapToInterval={pageW}
        decelerationRate="fast"
      >
        <Page w={pageW}>
          <Banner sub="오늘 결성!">전국엄지노동조합</Banner>
          <Pop>
            <Thumb mood="shout" band="위원장" size={150} />
          </Pop>
          <Title size={28} style={styles.center}>내 엄지는 노동자예요</Title>
          <Text style={styles.body}>
            하루 종일 스크롤하느라 쉬지 못한 내 엄지들이{"\n"}
            <Text style={styles.b}>노동조합</Text>을 만들었어요.{"\n"}
            그리고 나는… <Text style={[styles.b, { color: colors.brand }]}>폰 회사 사장님</Text>이에요.
          </Text>
        </Page>

        <Page w={pageW}>
          <Title size={28} style={styles.center}>규칙은 딱 두 개</Title>
          <View style={styles.mock}>
            <View style={styles.mockApp}>
              <Text style={styles.mockAppText}>▶ 쇼츠 보는 중…</Text>
            </View>
            <Pop delay={250}>
              <View style={styles.mockCard}>
                <Thumb mood="shout" band="위원장" size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.mockTitle}>쉬는 시간 요구!</Text>
                  <Text style={styles.small}>엄지가 25분째 일하고 있어요</Text>
                </View>
              </View>
              <View style={styles.mockBtns}>
                <Text style={styles.mockYes}>5분 쉬기</Text>
                <Text style={styles.mockNo}>무시하기</Text>
              </View>
            </Pop>
          </View>
          <Text style={styles.body}>
            <Text style={styles.b}>①</Text> 유튜브·인스타 같은 앱을 오래 쓰면{"\n"}엄지가 <Text style={styles.b}>쉬자고 요청</Text>해요.{"\n"}
            <Text style={styles.b}>②</Text> 무시하면… 다음 장에서 보여 드릴게요.
          </Text>
        </Page>

        <Page w={pageW}>
          <Title size={30} style={styles.center}>무시하면 우르르!</Title>
          <Stamp>멈춰!</Stamp>
          <Text style={styles.body}>
            무시하면 <Text style={[styles.b, { color: colors.brand }]}>엄지들이 몰려와서 "멈춰!"</Text>를 외쳐요.{"\n"}
            폰을 막지는 않아요. 그냥 엄청 시끄러울 뿐.{"\n\n"}
            쉬는 시간을 지키면 <Text style={[styles.b, { color: colors.ok }]}>복지포인트</Text>가 쌓이고,{"\n"}
            포인트로 엄지들에게 <Text style={styles.b}>모자·조끼·뱃지</Text>를 입힐 수 있어요.
          </Text>
        </Page>
      </ScrollView>
    </Screen>
  );
}

function Page({ w, children }: { w: number; children: React.ReactNode }) {
  return <View style={[styles.page, { width: w }]}>{children}</View>;
}

/** 쾅 하고 튀어나오기 */
function Pop({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([Animated.delay(delay), Animated.spring(v, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true })]).start();
  }, [v, delay]);
  return <Animated.View style={{ alignSelf: "stretch", alignItems: "center", opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  page: { gap: 16, alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  center: { textAlign: "center" },
  body: { color: colors.text, fontSize: 16, lineHeight: 26, textAlign: "center" },
  b: { fontWeight: "900" },
  small: { color: colors.sub, fontSize: 12 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { width: 24, backgroundColor: colors.brand },
  mock: { width: "88%", borderRadius: 22, borderWidth: 6, borderColor: colors.text, backgroundColor: "#333", padding: 10, gap: 10 },
  mockApp: { height: 70, borderRadius: 10, backgroundColor: "#555", justifyContent: "center", alignItems: "center" },
  mockAppText: { color: "#ddd", fontWeight: "700" },
  mockCard: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff", borderTopLeftRadius: 14, borderTopRightRadius: 14, padding: 10, alignSelf: "stretch" },
  mockTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.brand },
  mockBtns: { backgroundColor: "#fff", borderBottomLeftRadius: 14, borderBottomRightRadius: 14, padding: 10, paddingTop: 0, gap: 6, alignSelf: "stretch" },
  mockYes: { backgroundColor: colors.brand, color: "#fff", fontWeight: "900", textAlign: "center", paddingVertical: 8, borderRadius: 10, overflow: "hidden" },
  mockNo: { backgroundColor: "#F3EEEC", color: colors.sub, fontWeight: "800", textAlign: "center", paddingVertical: 7, borderRadius: 10, overflow: "hidden" },
});
