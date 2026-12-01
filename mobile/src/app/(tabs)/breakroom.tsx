import * as Haptics from "expo-haptics";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { recordRest } from "@/lib/usage";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Thumb } from "@/components/Thumb";
import { Card, Quote, Stamp, Title } from "@/components/ui";
import { type BreakState, DEED_PRESETS, PROGRAMS, type Program, addDeed, completeProgram, getBreakState } from "@/lib/welfare";
import { bossTitle } from "@/lib/profile";
import { colors, fonts } from "@/theme/colors";

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * 노조 휴게실: 휴게를 수락하면 여기로 온다.
 * 근로기준법 제54조 ② "휴게시간은 근로자가 자유롭게 이용할 수 있다."
 */
export default function Breakroom() {
  const { notif } = useLocalSearchParams<{ notif?: string }>();
  const [s, setS] = useState<BreakState | null>(null);
  const [now, setNow] = useState(Date.now());
  const [picked, setPicked] = useState<Program | null>(null);
  const [left, setLeft] = useState(0); // 프로그램 남은 초
  const [step, setStep] = useState(0);
  const [done, setDone] = useState<number | null>(null); // 받은 포인트
  const [deed, setDeed] = useState("");
  const [deedSaved, setDeedSaved] = useState(false);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // 알림의 '휴게 수락'으로 들어왔으면 여기서 휴게를 기록 (오버레이 권한이 없을 때)
    if (notif === "rest") recordRest();
  }, [notif]);

  // 탭이라 화면이 계속 살아 있으므로, 들어올 때마다 휴게 상태를 새로 읽는다
  useFocusEffect(
    useCallback(() => {
      getBreakState().then(setS);
      setNow(Date.now());
      const t = setInterval(() => setNow(Date.now()), 1000);
      return () => clearInterval(t);
    }, []),
  );

  useEffect(() => () => {
    if (tick.current) clearInterval(tick.current);
  }, []);

  const start = (p: Program) => {
    setPicked(p);
    setStep(0);
    setLeft(p.seconds);
    if (tick.current) clearInterval(tick.current);
    if (p.seconds > 0) {
      tick.current = setInterval(() => {
        setLeft((l) => {
          const next = l - 1;
          if (p.steps) setStep(Math.min(p.steps.length - 1, Math.floor(((p.seconds - next) / p.seconds) * p.steps.length)));
          if (next <= 0 && tick.current) clearInterval(tick.current);
          return Math.max(0, next);
        });
      }, 1000);
    }
  };

  const finish = async () => {
    if (!picked) return;
    const got = await completeProgram(picked);
    setDone(got);
    setS(await getBreakState());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const saveDeed = async (text: string) => {
    if (!text.trim()) return;
    await addDeed(text);
    setDeedSaved(true);
  };

  const remain = s ? s.endsAt - now : 0;
  const breakOver = !!s?.rest && remain <= 0;

  return (
    <Screen tab scroll>
      <View style={styles.top}>
        <View>
          <Text style={styles.small}>전국엄지노동조합</Text>
          <Title size={28}>노조 휴게실</Title>
        </View>
        {s?.rest ? (
          <View style={styles.clock}>
            <Text style={styles.clockLabel}>{breakOver ? "휴게 끝" : "남은 휴게"}</Text>
            <Text style={styles.clockNum}>{breakOver ? "0:00" : mmss(remain)}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.hero}>
        <Thumb mood={s?.violated ? "shout" : "cry"} band="위원장" size={84} />
        <Quote>
          {s?.violated
            ? `${bossTitle()}, 휴게 중에 엄지를 부르셨군요. 판례상 그건 근로시간입니다(2021다220062). 이번 휴게 포인트는 없습니다.`
            : s?.rest
              ? "휴게 보장 감사합니다! 휴게시간은 근로자가 자유롭게 이용할 수 있습니다(제54조 ②). 오늘의 복지 프로그램을 골라 주십시오."
              : "휴게실은 언제나 열려 있습니다. 다만 포인트는 요구서에서 휴게를 수락했을 때만 드립니다."}
        </Quote>
      </View>

      {done !== null ? (
        <Card style={styles.doneCard}>
          <Stamp color={colors.ok}>{done > 0 ? `+${done}P` : "완료"}</Stamp>
          <Title size={22}>{picked?.place} 이용 완료</Title>
          <Text style={styles.body}>
            {done > 0 ? `복지포인트가 적립됐습니다. 노조는 ${bossTitle()}을 믿습니다.` : "이번 휴게로는 이미 포인트를 받았거나, 받을 수 없는 휴게예요. 그래도 잘 쉬셨습니다!"}
          </Text>
          <View style={styles.divider} />
          <Text style={styles.label}>쉬는 동안 한 일, 노조 소식지 미담란에 실을까요?</Text>
          {deedSaved ? (
            <Text style={styles.saved}>소식지 미담란에 실렸습니다. 노사 관계 훈풍!</Text>
          ) : (
            <>
              <View style={styles.chips}>
                {DEED_PRESETS.map((d) => (
                  <Pressable key={d} onPress={() => saveDeed(d)} style={styles.chip} accessibilityRole="button">
                    <Text style={styles.chipText}>{d}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.inputRow}>
                <TextInput
                  value={deed}
                  onChangeText={setDeed}
                  placeholder="직접 쓰기 (예: 동생이랑 산책 20분)"
                  placeholderTextColor={colors.sub}
                  style={styles.input}
                  maxLength={40}
                />
                <Pressable onPress={() => saveDeed(deed)} style={styles.send} accessibilityRole="button">
                  <Text style={styles.sendText}>제보</Text>
                </Pressable>
              </View>
            </>
          )}
        </Card>
      ) : picked ? (
        <Card>
          <Text style={styles.label}>{picked.place}</Text>
          <Title size={26}>{picked.name}</Title>
          <Text style={styles.body}>{picked.how}</Text>
          {picked.steps ? <Text style={styles.stepText}>{picked.steps[step]}</Text> : null}
          {picked.seconds > 0 ? <Text style={styles.big}>{left}초</Text> : null}
          <PrimaryButton
            title={picked.seconds > 0 && left > 0 ? "진행 중…" : "다 했습니다"}
            variant="mint"
            disabled={picked.seconds > 0 && left > 0}
            onPress={finish}
          />
          <PrimaryButton title="다른 프로그램 고르기" variant="ghost" onPress={() => setPicked(null)} />
        </Card>
      ) : (
        <View style={styles.menu}>
          {PROGRAMS.map((p) => (
            <Pressable key={p.key} onPress={() => start(p)} style={({ pressed }) => [styles.program, pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button">
              <Text style={styles.place}>{p.place}</Text>
              <Text style={styles.pname}>{p.name}</Text>
              <Text style={styles.small}>{p.how}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  small: { color: colors.sub, fontSize: 12, lineHeight: 17 },
  clock: { alignItems: "flex-end" },
  clockLabel: { color: colors.sub, fontSize: 12 },
  clockNum: { fontFamily: fonts.display, fontSize: 30, color: colors.ok, fontVariant: ["tabular-nums"] },
  hero: { flexDirection: "row", alignItems: "center", gap: 4 },
  menu: { gap: 10 },
  program: { backgroundColor: colors.okBg, borderRadius: 12, padding: 14, gap: 2, borderWidth: 1, borderColor: "#BFE5CF" },
  place: { color: colors.ok, fontWeight: "800", fontSize: 12 },
  pname: { fontFamily: fonts.display, fontSize: 20, color: colors.text },
  label: { color: colors.sub, fontWeight: "700", fontSize: 13 },
  body: { color: colors.text, lineHeight: 22 },
  stepText: { fontFamily: fonts.display, fontSize: 22, color: colors.ok, textAlign: "center", marginVertical: 6 },
  big: { fontFamily: fonts.display, fontSize: 48, textAlign: "center", color: colors.text },
  doneCard: { borderColor: colors.ok, backgroundColor: colors.okBg },
  divider: { borderBottomWidth: 1, borderColor: "#BFE5CF", marginVertical: 4 },
  saved: { color: colors.ok, fontWeight: "800" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { color: colors.text, fontSize: 14 },
  inputRow: { flexDirection: "row", gap: 8 },
  input: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, height: 44, color: colors.text, fontSize: 15 },
  send: { backgroundColor: colors.ok, borderRadius: 10, paddingHorizontal: 16, justifyContent: "center" },
  sendText: { color: "#fff", fontWeight: "800" },
});
