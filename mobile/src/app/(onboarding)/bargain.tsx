import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Thumb, type ThumbMood } from "@/components/Thumb";
import { Card, Quote, Title } from "@/components/ui";
import { AVERAGE, type Agreement, DEFAULT_AGREEMENT, hours, stages } from "@/lib/law";
import { getAgreement, isOnboarded, saveAgreement } from "@/lib/storage";
import { colors, fonts } from "@/theme/colors";

/** "23:00"에 분을 더해 다시 "HH:mm" */
function shiftTime(hhmm: string, delta: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const t = (((h * 60 + m + delta) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

type Say = { mood: ThumbMood; text: string };

const OPENING: Say = { mood: "calm", text: "사장님, 노조 요구안입니다. 평균 사장님보다 한 단계 덜 쓰는 기준으로 준비했습니다." };

/**
 * 단체교섭: 엄지근로기준법 숫자를 위원장과 협상한다.
 * 사장(나)에게 유리하게 바꾸면 위원장이 항의하고, 평균 수준을 넘으면 거부한다.
 */
export default function Bargain() {
  const [a, setA] = useState<Agreement>(DEFAULT_AGREEMENT);
  const [say, setSay] = useState<Say>(OPENING);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    getAgreement().then(setA);
    isOnboarded().then(setEditing);
  }, []);

  /** 숫자 하나 바꾸기. looser = 사장에게 유리한 방향 */
  const change = (patch: Partial<Agreement>, looser: boolean, capped = false) => {
    if (capped) {
      setSay({ mood: "shout", text: "그건 평균 사장님 수준입니다! 이 이상은 서명 못 합니다." });
      return;
    }
    setA((prev) => ({ ...prev, ...patch }));
    setSay(
      looser
        ? { mood: "shout", text: "사장님, 그건 좀… 엄지들 생각도 해 주십시오." }
        : { mood: "cry", text: "사장님…! 이렇게까지 양보해 주시다니…" },
    );
  };

  const s = stages(a);

  const onNext = async () => {
    await saveAgreement(a);
    router.push("/sign");
  };

  return (
    <Screen step={editing ? "재교섭" : "3 / 4"} scroll footer={<PrimaryButton title="협약서 검토하기" onPress={onNext} />}>
      <Title>단체교섭</Title>
      <View style={styles.table}>
        <Thumb mood={say.mood} band="위원장" size={78} />
        <Quote>{say.text}</Quote>
      </View>

      <Article no="제1조" name="법정근로" note="갈망 앱 하루 근로시간 (평균 2~3시간)">
        <Stepper
          value={hours(a.dailyLegalMin)}
          onMinus={() => a.dailyLegalMin > 60 && change({ dailyLegalMin: a.dailyLegalMin - 15 }, false)}
          onPlus={() => change({ dailyLegalMin: a.dailyLegalMin + 15 }, true, a.dailyLegalMin + 15 > AVERAGE.dailyLegalMin)}
        />
        <Stepper
          label="연장 한도"
          value={`+${hours(a.overtimeMin)}`}
          onMinus={() => a.overtimeMin > 0 && change({ overtimeMin: a.overtimeMin - 15 }, false)}
          onPlus={() => change({ overtimeMin: a.overtimeMin + 15 }, true, a.overtimeMin + 15 > 90)}
        />
      </Article>

      <Article no="제2조" name="휴게" note="연속 근로 몇 분에 5분 휴게를 요구할지 (포모도로 25분)">
        <Stepper
          value={`${a.restMin}분`}
          onMinus={() => a.restMin > 15 && change({ restMin: a.restMin - 5 }, false)}
          onPlus={() => change({ restMin: a.restMin + 5 }, true, a.restMin + 5 > AVERAGE.restMin)}
        />
        <Stepper
          label="무시하면 몇 분 뒤 출동"
          value={`${a.stepMin}분`}
          onMinus={() => a.stepMin > 5 && change({ stepMin: a.stepMin - 5 }, false)}
          onPlus={() => change({ stepMin: a.stepMin + 5 }, true, a.stepMin + 5 > 15)}
        />
        <Text style={styles.small}>
          무시하면 {s.picket}분에 엄지들이 몰려오고, {s.strike}분·{s.committee}분에 더 많이 몰려와요
        </Text>
        <View style={styles.switchRow}>
          <Text style={styles.label}>엄지 군단 출동 화면 띄우기</Text>
          <Switch
            value={a.picket}
            onValueChange={(v) => change({ picket: v }, !v)}
            trackColor={{ true: colors.brand, false: colors.line }}
            thumbColor="#fff"
          />
        </View>
      </Article>

      <Article no="제3조" name="야간근로" note="자기 전 1시간은 폰을 쉬라는 권고를 반영했어요">
        <Stepper
          label="시작"
          value={a.nightStart}
          onMinus={() => change({ nightStart: shiftTime(a.nightStart, -30) }, false)}
          onPlus={() => change({ nightStart: shiftTime(a.nightStart, 30) }, true, a.nightStart === "01:00")}
        />
        <Stepper
          label="끝"
          value={a.nightEnd}
          onMinus={() => change({ nightEnd: shiftTime(a.nightEnd, -30) }, true, a.nightEnd === "05:00")}
          onPlus={() => change({ nightEnd: shiftTime(a.nightEnd, 30) }, false)}
        />
      </Article>

      <Article no="제4조" name="주간 상한" note="제1조에서 자동으로 정해져요">
        <Text style={styles.value}>
          법정 {hours(a.dailyLegalMin * 7)} · 상한 {hours((a.dailyLegalMin + a.overtimeMin) * 7)}
        </Text>
      </Article>

      <Article no="제5조" name="무단 호출" note="하루 잠금 해제 횟수 (평균 100~200회)">
        <Stepper
          value={`${a.unlockLimit}회`}
          onMinus={() => a.unlockLimit > 40 && change({ unlockLimit: a.unlockLimit - 10 }, false)}
          onPlus={() => change({ unlockLimit: a.unlockLimit + 10 }, true, a.unlockLimit + 10 > AVERAGE.unlockLimit)}
        />
      </Article>
    </Screen>
  );
}

function Article({ no, name, note, children }: { no: string; name: string; note: string; children: React.ReactNode }) {
  return (
    <Card>
      <Text style={styles.article}>
        <Text style={{ color: colors.brand }}>{no}</Text> {name}
      </Text>
      <Text style={styles.small}>{note}</Text>
      {children}
    </Card>
  );
}

function Stepper({ label, value, onMinus, onPlus }: { label?: string; value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.label}>{label ?? ""}</Text>
      <Pressable onPress={onMinus} style={styles.stepBtn} accessibilityRole="button" accessibilityLabel={`${label ?? ""} 줄이기`}>
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Text style={styles.value}>{value}</Text>
      <Pressable onPress={onPlus} style={styles.stepBtn} accessibilityRole="button" accessibilityLabel={`${label ?? ""} 늘리기`}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  table: { flexDirection: "row", alignItems: "center", gap: 6 },
  article: { fontFamily: fonts.display, fontSize: 20, color: colors.text },
  small: { color: colors.sub, fontSize: 13, lineHeight: 19 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { flex: 1, color: colors.text, fontSize: 15 },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: { color: colors.text, fontSize: 20 },
  value: { color: colors.text, fontSize: 18, fontWeight: "800", minWidth: 96, textAlign: "center", fontVariant: ["tabular-nums"] },
  switchRow: { flexDirection: "row", alignItems: "center" },
});
