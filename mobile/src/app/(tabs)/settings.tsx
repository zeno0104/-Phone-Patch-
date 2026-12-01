import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Thumb } from "@/components/Thumb";
import { Card, Title } from "@/components/ui";
import type { Look } from "@/lib/gear";
import { DEFAULT_AGREEMENT } from "@/lib/law";
import { type Profile, logout, profileNow, renameBoss, resetProfile } from "@/lib/profile";
import { getAgreement, getCravingApps, resetAll, saveAgreement } from "@/lib/storage";
import {
  canDrawOverlays,
  hasUsagePermission,
  openOverlaySettings,
  openUsageSettings,
  previewSwarmOverlay,
  startWatcher,
} from "@/lib/usage";
import { getWelfare, resetWelfare } from "@/lib/welfare";
import { colors, fonts } from "@/theme/colors";

/** 설정: 내 정보(사장님 이름·계정), 규칙, 권한, 개발용 도구 */
export default function Settings() {
  const [p, setP] = useState<Profile>(profileNow());
  const [name, setName] = useState(profileNow().bossName);
  const [look, setLook] = useState<Look>({});
  const [msg, setMsg] = useState("");
  const [usageOk, setUsageOk] = useState(true);
  const [overlayOk, setOverlayOk] = useState(true);
  const [dev, setDev] = useState(false);

  const refresh = useCallback(async () => {
    setP(profileNow());
    setName(profileNow().bossName);
    setLook((await getWelfare()).equipped);
    setUsageOk(await hasUsagePermission());
    setOverlayOk(canDrawOverlays());
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const saveName = async () => {
    const n = name.trim();
    if (!n) {
      setMsg("이름을 한 글자 이상 적어 주세요.");
      return;
    }
    const err = await renameBoss(n);
    setMsg(err ?? `이제부터 ${n} 사장님이라고 부를게요.`);
    refresh();
  };

  /** 개발용: 협약 숫자를 바꾸고 감시 서비스에 바로 전달 */
  const tryAgreement = async (patch: Partial<typeof DEFAULT_AGREEMENT>, note: string) => {
    const t = { ...(await getAgreement()), ...patch };
    await saveAgreement(t);
    startWatcher(await getCravingApps(), t);
    setMsg(note);
  };

  return (
    <Screen tab scroll>
      <Title>설정</Title>
      {msg ? <Text style={styles.msg}>{msg}</Text> : null}

      <Text style={styles.section}>내 정보</Text>
      <Card>
        <View style={styles.me}>
          <Thumb mood="sly" band={null} tie look={look} size={60} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.label}>(주)내손안의폰 대표이사</Text>
            <Text style={styles.big}>{p.bossName ? `${p.bossName} 사장님` : "이름 없는 사장님"}</Text>
            <Text style={styles.small}>{p.email ? `가입 계정 · ${p.email}` : "아직 가입 안 함 (폰에만 저장 중)"}</Text>
          </View>
        </View>
        <Text style={styles.label}>사장님 이름</Text>
        <View style={styles.inputRow}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="예: 김철수"
            placeholderTextColor={colors.sub}
            style={styles.input}
            maxLength={12}
            returnKeyType="done"
            onSubmitEditing={saveName}
          />
          <Pressable onPress={saveName} style={styles.save} accessibilityRole="button">
            <Text style={styles.saveText}>저장</Text>
          </Pressable>
        </View>
        {p.email ? (
          <PrimaryButton
            title="로그아웃"
            variant="ghost"
            onPress={async () => {
              await logout();
              setMsg("로그아웃했어요. 기록은 폰에 그대로 남아 있어요.");
              refresh();
            }}
          />
        ) : (
          <PrimaryButton title="회원가입 · 로그인" onPress={() => router.push({ pathname: "/signup", params: { from: "settings" } })} />
        )}
      </Card>

      <Text style={styles.section}>규칙 (단체협약)</Text>
      <Card>
        <Row title="지금 규칙 보기" sub="협약서 전문" onPress={() => router.push("/agreement")} />
        <Row title="규칙 바꾸기" sub="시간·횟수 다시 정하기 (재교섭)" onPress={() => router.push("/bargain")} />
        <Row title="감시할 앱 바꾸기" sub="유튜브·인스타처럼 오래 쓰는 앱" onPress={() => router.push("/pick-apps")} />
        <Row title="야간근로 명세서" sub="어젯밤 엄지가 일한 기록" onPress={() => router.push("/slip")} last />
      </Card>

      <Text style={styles.section}>권한</Text>
      <Card>
        <Row title="사용 기록 보기" sub={usageOk ? "켜짐" : "꺼짐 · 눌러서 켜기"} warn={!usageOk} onPress={openUsageSettings} />
        <Row title="다른 앱 위에 표시" sub={overlayOk ? "켜짐 · 엄지들이 출동할 수 있어요" : "꺼짐 · 눌러서 켜기"} warn={!overlayOk} onPress={openOverlaySettings} last />
      </Card>

      <Text style={styles.section}>도움말</Text>
      <Card>
        <Row title="사용법 다시 보기" sub="엄지노조 3장 만화" onPress={() => router.push({ pathname: "/welcome", params: { replay: "1" } })} />
        <Row
          title="다른 앱 위로 엄지 출동 미리보기"
          sub={overlayOk ? "지금 바로 몰려와요" : "'다른 앱 위에 표시'를 먼저 켜 주세요"}
          onPress={() => (overlayOk ? previewSwarmOverlay() : openOverlaySettings())}
          last
        />
      </Card>

      <Pressable onPress={() => setDev((v) => !v)} hitSlop={10}>
        <Text style={styles.devToggle}>{dev ? "개발용 도구 닫기 ▲" : "개발용 도구 ▼"}</Text>
      </Pressable>
      {dev ? (
        <Card>
          <PrimaryButton title="쉬자 요청 1분 · 출동 1분 간격으로 시험" variant="ghost" onPress={() => tryAgreement({ restMin: 1, stepMin: 1 }, "1분 쓰면 요청, 무시하면 1분 뒤 출동해요.")} />
          <PrimaryButton title="하루 기본 시간 1분으로 시험" variant="ghost" onPress={() => tryAgreement({ dailyLegalMin: 1, overtimeMin: 1 }, "하루 1분 + 연장 1분으로 바꿨어요.")} />
          <PrimaryButton
            title="야간근로를 지금부터로 시험"
            variant="ghost"
            onPress={() => {
              const d = new Date();
              const pad = (n: number) => String(n).padStart(2, "0");
              const startM = d.getHours() * 60 + (d.getMinutes() < 30 ? 0 : 30);
              const endM = (startM + 120) % 1440;
              tryAgreement(
                { nightStart: `${pad(Math.floor(startM / 60))}:${pad(startM % 60)}`, nightEnd: `${pad(Math.floor(endM / 60))}:${pad(endM % 60)}` },
                "지금부터 2시간을 야간으로 바꿨어요.",
              );
            }}
          />
          <PrimaryButton
            title="규칙을 기본값으로 되돌리기"
            variant="ghost"
            onPress={async () => {
              const cur = await getAgreement();
              await tryAgreement({ ...DEFAULT_AGREEMENT, signature: cur.signature, signedAt: cur.signedAt }, "기본 규칙으로 되돌렸어요.");
            }}
          />
          <PrimaryButton
            title="처음부터 다시 (모든 기록 삭제)"
            variant="ghost"
            onPress={async () => {
              await resetAll();
              await resetWelfare();
              await resetProfile();
              router.replace("/welcome");
            }}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

function Row({ title, sub, onPress, last, warn }: { title: string; sub: string; onPress: () => void; last?: boolean; warn?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.rowLine, pressed && { opacity: 0.6 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={[styles.small, warn && { color: colors.brand, fontWeight: "800" }]}>{sub}</Text>
      </View>
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  msg: { color: colors.ok, fontWeight: "800" },
  section: { fontFamily: fonts.display, fontSize: 18, color: colors.text, marginTop: 4 },
  me: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { color: colors.sub, fontSize: 12, fontWeight: "700" },
  big: { fontFamily: fonts.display, fontSize: 22, color: colors.text },
  small: { color: colors.sub, fontSize: 13, lineHeight: 18 },
  inputRow: { flexDirection: "row", gap: 8 },
  input: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, height: 46, color: colors.text, fontSize: 16 },
  save: { backgroundColor: colors.brand, borderRadius: 10, paddingHorizontal: 18, justifyContent: "center" },
  saveText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 8 },
  rowLine: { borderBottomWidth: 1, borderColor: colors.line },
  rowTitle: { color: colors.text, fontWeight: "800", fontSize: 16 },
  chev: { color: colors.sub, fontSize: 24 },
  devToggle: { color: colors.sub, textAlign: "center", fontWeight: "700", paddingVertical: 6 },
});
