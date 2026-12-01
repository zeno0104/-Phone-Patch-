import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Screen } from "@/components/Screen";
import { ThumbArt } from "@/components/Thumb";
import { ShareCard } from "@/components/ShareCard";
import { Banner } from "@/components/ui";
import { hours } from "@/lib/law";
import { getAgreement } from "@/lib/storage";
import { DAY, monthDay, startOfWeek } from "@/lib/time";
import { type Office, loadOffice } from "@/lib/union";
import { getUnionEvents } from "@/lib/usage";
import { DEED_PRESETS, type Deed, addDeed, getWelfare } from "@/lib/welfare";
import { bossTitle } from "@/lib/profile";
import { colors, fonts } from "@/theme/colors";

type Issue = {
  no: number;
  headline: string;
  lead: string;
  deeds: Deed[];
  rests: number;
  strikes: number;
};

/** 이번 주 사건으로 소식지 한 호를 만든다 (템플릿. 백엔드가 생기면 Claude API로) */
async function makeIssue(o: Office): Promise<Issue> {
  const a = await getAgreement();
  const now = Date.now();
  const week = startOfWeek(now);
  const ev = getUnionEvents().filter((e) => e.at >= week);
  const rests = ev.filter((e) => e.type === "rest" || e.type === "night_off" || e.type === "overtime_off").length;
  // 엄지 군단 출동 = 묵살 뒤 첫 군단(picket). 옛 기록은 strike로 남아 있을 수 있다
  const strikes = Math.max(ev.filter((e) => e.type === "picket").length, ev.filter((e) => e.type === "strike").length);
  const deeds = (await getWelfare()).deeds.filter((d) => d.at >= week);
  const no = Math.max(1, Math.floor((now - (a.signedAt ?? now)) / (7 * DAY)) + 1);

  let headline: string;
  let lead: string;
  if (strikes === 0 && rests > 0) {
    headline = `노사, 이번 주 엄지 출동 0회… 휴게 ${rests}회 보장`;
    lead = "사측이 요구서에 성실히 응하면서 노사 관계가 훈풍을 맞고 있다.";
  } else if (strikes > rests) {
    headline = `사측, 이번 주 엄지 군단 ${strikes}차례 출동시켜`;
    lead = "노조는 사측의 요구서 묵살이 반복되고 있다며 유감을 표했다.";
  } else if (strikes > 0) {
    headline = "출동과 타결 오간 한 주… 노사 줄다리기 계속";
    lead = `엄지 출동 ${strikes}회, 휴게 보장 ${rests}회. 위원장은 "아직 갈 길이 멀다"고 밝혔다.`;
  } else {
    headline = "조용한 한 주, 노조 사무실은 평화";
    lead = `이번 주 엄지 근로는 ${hours(o.weekMin)}. 위원장은 "이대로만 가자"고 말했다.`;
  }
  return { no, headline, lead, deeds, rests, strikes };
}

/** 노조 소식지: 이번 주 노사 관계 + 사장님 미담 */
export default function News() {
  const [issue, setIssue] = useState<Issue | null>(null);
  const [text, setText] = useState("");

  const refresh = useCallback(async () => {
    setIssue(await makeIssue(await loadOffice()));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const report = async (t: string) => {
    if (!t.trim()) return;
    await addDeed(t);
    setText("");
    refresh();
  };

  return (
    <Screen tab scroll>
      {!issue ? (
        <View />
      ) : (
        <>
          <ShareCard label="1면 이미지로 공유">
            <View style={{ gap: 12 }}>
              <Banner sub={`제${issue.no}호 · ${monthDay(Date.now())} 발행`}>엄지노조 소식지</Banner>
              <View style={styles.paper}>
                <Text style={styles.headline}>{issue.headline}</Text>
                <Text style={styles.lead}>{issue.lead}</Text>
                <View style={styles.stats}>
                  <Text style={styles.stat}>휴게 보장 {issue.rests}회</Text>
                  <Text style={styles.stat}>엄지 출동 {issue.strikes}회</Text>
                </View>
                {issue.deeds[0] ? <Text style={styles.small}>[미담] {bossTitle()}, "{issue.deeds[0].text}"… 노사 관계 훈풍</Text> : null}
              </View>
            </View>
          </ShareCard>

          <Text style={styles.section}>{bossTitle()} 미담</Text>
          {issue.deeds.length === 0 ? (
            <Text style={styles.small}>이번 주 미담이 아직 없어요. 쉬는 동안 한 일을 제보하면 기사가 돼요.</Text>
          ) : (
            issue.deeds.map((d, i) => (
              <View key={i} style={styles.article}>
                <ThumbArt mood="cry" band="기자" size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.tag}>[미담] {monthDay(d.at)}</Text>
                  <Text style={styles.articleTitle}>{bossTitle()}, "{d.text}"… 노사 관계 훈풍</Text>
                  <Text style={styles.small}>현장 엄지들은 "이런 사장님이라면 평생 일하겠다"며 감격했다.</Text>
                </View>
              </View>
            ))
          )}

          <View style={styles.reportBox}>
            <Text style={styles.label}>미담 제보</Text>
            <View style={styles.chips}>
              {DEED_PRESETS.map((d) => (
                <Pressable key={d} onPress={() => report(d)} style={styles.chip} accessibilityRole="button">
                  <Text style={styles.chipText}>{d}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.inputRow}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="직접 쓰기 (예: 엄마랑 통화 30분)"
                placeholderTextColor={colors.sub}
                style={styles.input}
                maxLength={40}
              />
              <Pressable onPress={() => report(text)} style={styles.send} accessibilityRole="button">
                <Text style={styles.sendText}>제보</Text>
              </Pressable>
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 6, padding: 16, gap: 8 },
  headline: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, color: colors.text },
  lead: { color: colors.text, lineHeight: 22 },
  stats: { flexDirection: "row", gap: 12 },
  stat: { color: colors.brand, fontWeight: "800" },
  section: { fontFamily: fonts.display, fontSize: 20, color: colors.text },
  small: { color: colors.sub, fontSize: 13, lineHeight: 19 },
  article: { flexDirection: "row", gap: 10, alignItems: "center", borderBottomWidth: 1, borderColor: colors.line, paddingBottom: 10 },
  tag: { color: colors.ok, fontWeight: "900", fontSize: 12 },
  articleTitle: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: colors.text },
  reportBox: { gap: 8, backgroundColor: colors.okBg, borderRadius: 12, padding: 14 },
  label: { color: colors.ok, fontWeight: "800" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { color: colors.text, fontSize: 14 },
  inputRow: { flexDirection: "row", gap: 8 },
  input: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, height: 44, color: colors.text, fontSize: 15 },
  send: { backgroundColor: colors.ok, borderRadius: 10, paddingHorizontal: 16, justifyContent: "center" },
  sendText: { color: "#fff", fontWeight: "800" },
});
