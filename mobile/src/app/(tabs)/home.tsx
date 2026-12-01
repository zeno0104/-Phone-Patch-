import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { ShareCard } from "@/components/ShareCard";
import { Swarm } from "@/components/Swarm";
import { Thumb, ThumbArt } from "@/components/Thumb";
import { Card, Quote, Title } from "@/components/ui";
import { dailyMax, hours } from "@/lib/law";
import { bossTitle } from "@/lib/profile";
import { getAgreement, getCravingApps } from "@/lib/storage";
import { type Office, loadOffice } from "@/lib/union";
import { canDrawOverlays, hasUsagePermission, openOverlaySettings, startWatcher } from "@/lib/usage";
import { type WelfareSummary, effectiveAgreement, settleWelfare } from "@/lib/welfare";
import { colors, fonts } from "@/theme/colors";

// 한도를 넘었을 때 홈에서 엄지들이 몰려오는 간격 (매번 열 때마다는 과하니까)
const SWARM_EVERY_MS = 10 * 60_000;
let lastSwarmAt = 0;

/** 노조 사무실 (홈): 오늘 남은 시간 하나만 크게 */
export default function Home() {
  const [o, setO] = useState<Office | null>(null);
  const [usageOk, setUsageOk] = useState(true);
  const [overlayOk, setOverlayOk] = useState(true);
  const [wf, setWf] = useState<WelfareSummary | null>(null);
  const [swarm, setSwarm] = useState(0);

  const refresh = useCallback(async () => {
    const usage = await hasUsagePermission();
    setUsageOk(usage);
    setOverlayOk(canDrawOverlays());
    const office = await loadOffice();
    const welfare = await settleWelfare(office.noDisputeDays);
    // 감시 서비스에 오늘의 협약을 전달 (연차면 법정근로 절반). 꺼져 있었으면 이걸로 다시 켜진다
    if (usage) startWatcher(await getCravingApps(), effectiveAgreement(await getAgreement(), welfare.onLeave));
    if (welfare.gained.length > 0) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setO(office);
    setWf(welfare);
    // 오늘 법정근로를 넘겼으면 엄지들이 우르르
    if (office.todayMin >= office.agreement.dailyLegalMin && Date.now() - lastSwarmAt > SWARM_EVERY_MS) {
      lastSwarmAt = Date.now();
      setSwarm((n) => n + 1);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
      const sub = AppState.addEventListener("change", (s) => {
        if (s === "active") refresh();
      });
      return () => sub.remove();
    }, [refresh]),
  );

  if (!o) return <Screen tab><View /></Screen>;
  const a = o.agreement;
  const max = dailyMax(a);
  const over = o.todayMin > max;
  const overtime = !over && o.todayMin >= a.dailyLegalMin;
  const crowd = over ? 22 : 14;

  return (
    <Screen
      tab
      scroll
      overlay={
        <Swarm
          play={swarm}
          count={crowd}
          look={wf?.equipped}
          message={`${bossTitle()}, 오늘 ${hours(o.todayMin)}째예요!`}
        />
      }
    >
      <View>
        <Text style={styles.small}>전국엄지노동조합 · {bossTitle()}의 회사</Text>
        <Title size={26}>노조 사무실</Title>
      </View>

      <View style={styles.hero}>
        <Thumb mood={o.mood} band="위원장" look={wf?.equipped} size={92} />
        <Quote>{o.quote}</Quote>
      </View>

      {!usageOk ? (
        <Card style={styles.warn}>
          <Text style={styles.warnText}>사용 기록 권한이 꺼져 있어서 노조가 아무것도 못 보고 있어요.</Text>
          <PrimaryButton title="권한 다시 켜기" variant="ghost" onPress={() => router.push("/permission")} />
        </Card>
      ) : !overlayOk ? (
        <Card style={styles.warn}>
          <Text style={styles.warnText}>'다른 앱 위에 표시'를 켜야 엄지들이 몰려갈 수 있어요.</Text>
          <PrimaryButton title="다른 앱 위에 표시 켜기" variant="ghost" onPress={openOverlaySettings} />
        </Card>
      ) : null}

      {wf && wf.gained.length > 0 ? (
        <Card style={styles.gain}>
          <Text style={styles.gainTitle}>복지포인트 적립!</Text>
          {wf.gained.map((g) => (
            <Text key={g.id} style={styles.gainRow}>
              +{g.amount}P · {g.note}
            </Text>
          ))}
        </Card>
      ) : null}

      {/* 오늘 남은 시간: 이 앱에서 제일 중요한 숫자 */}
      <Pressable onPress={() => setSwarm((n) => (o.todayMin >= a.dailyLegalMin ? n + 1 : n))} accessibilityRole="summary">
        <Gauge used={o.todayMin} legal={a.dailyLegalMin} max={max} />
      </Pressable>

      <View style={styles.chips}>
        <View style={[styles.board, { backgroundColor: wf?.equipped.board ?? colors.board }]} accessible accessibilityLabel={`노사 무분규 누적 ${o.noDisputeDays}일`}>
          <Text style={styles.boardK}>무분규 현판</Text>
          <Text style={styles.boardV}>{o.noDisputeDays}일</Text>
        </View>
        <Chip k="복지포인트" v={`${(wf?.points ?? 0).toLocaleString("ko-KR")}P`} color="#B98900" onPress={() => router.navigate("/shop")} />
        <Chip k="오늘 쉰 횟수" v={`${o.restsToday}회`} color={colors.ok} onPress={() => router.navigate("/breakroom")} />
      </View>

      <Card style={styles.rule}>
        <Text style={styles.ruleTitle}>규칙은 딱 두 개</Text>
        <Text style={styles.ruleText}>① {a.restMin}분 연속으로 쓰면 엄지가 <Text style={styles.b}>쉬자고 요청</Text>해요</Text>
        <Text style={styles.ruleText}>② 무시하면 {a.stepMin}분 뒤 <Text style={[styles.b, { color: colors.brand }]}>엄지들이 우르르 몰려와요</Text></Text>
        <Text style={styles.small}>
          하루 {hours(a.dailyLegalMin)}{overtime ? " 넘김 · 연장 중" : ""}{over ? " · 한도 초과!" : ""} · 밤 {a.nightStart}~{a.nightEnd}은 엄지 퇴근 시간
        </Text>
      </Card>

      {wf ? (
        <Pressable onPress={() => router.push("/slip")} accessibilityRole="button">
          <Card style={styles.diary}>
            <Text style={styles.label}>엄지의 어젯밤 ›</Text>
            <Text style={styles.diaryText}>{wf.diary}</Text>
          </Card>
        </Pressable>
      ) : null}

      {o.alerts.map((x) => (
        <ShareCard key={x.key} label={`[${x.tag}] 이미지로 공유`}>
          <Card style={styles.alert}>
            <View style={styles.alertHead}>
              <ThumbArt mood={x.mood} band={x.key === "injury" ? null : "단결"} cast={x.key === "injury"} tie={x.key === "inspection"} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={styles.tag}>[{x.tag}]</Text>
                <Text style={styles.alertTitle}>{x.title}</Text>
              </View>
            </View>
            <Text style={styles.alertBody}>{x.body}</Text>
            <Text style={styles.small}>— 전국엄지노동조합 · 엄지노동조합 앱</Text>
          </Card>
        </ShareCard>
      ))}
    </Screen>
  );
}

/** 오늘 남은 시간 게이지: 초록(법정) → 노랑(연장) → 빨강(초과) */
function Gauge({ used, legal, max }: { used: number; legal: number; max: number }) {
  const fill = useRef(new Animated.Value(0)).current;
  const scale = Math.max(max, used);
  useEffect(() => {
    fill.setValue(0);
    Animated.spring(fill, { toValue: Math.min(1, used / scale), friction: 6, tension: 40, useNativeDriver: false }).start();
  }, [used, scale, fill]);

  const state = used > max ? "over" : used >= legal ? "extra" : "ok";
  const color = state === "over" ? colors.brand : state === "extra" ? "#E0A100" : colors.ok;
  const big = state === "over" ? `${hours(used - max)} 초과` : state === "extra" ? hours(max - used) : hours(legal - used);
  const caption = state === "over" ? "오늘 한도를 넘었어요" : state === "extra" ? "연장근로 남은 시간" : "오늘 남은 시간";

  return (
    <View style={[styles.gauge, { borderColor: color }]}>
      <Text style={styles.gaugeCaption}>{caption}</Text>
      <Text style={[styles.gaugeBig, { color }]}>{big}</Text>
      <View style={styles.track}>
        <View style={[styles.zone, { width: `${(legal / scale) * 100}%`, backgroundColor: colors.okBg }]} />
        <View style={[styles.zone, { width: `${((max - legal) / scale) * 100}%`, backgroundColor: colors.yellowBg }]} />
        <Animated.View
          style={[styles.fill, { backgroundColor: color, width: fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]}
        />
      </View>
      <View style={styles.legend}>
        <Text style={styles.small}>오늘 {hours(used)} 씀</Text>
        <Text style={styles.small}>
          기본 {hours(legal)} · 최대 {hours(max)}
        </Text>
      </View>
    </View>
  );
}

function Chip({ k, v, color, onPress }: { k: string; v: string; color: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.chip, pressed && { transform: [{ scale: 0.95 }] }]}>
      <Text style={styles.small}>{k}</Text>
      <Text style={[styles.chipV, { color }]}>{v}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  small: { color: colors.sub, fontSize: 12 },
  b: { fontWeight: "900", color: colors.text },
  hero: { flexDirection: "row", alignItems: "center", gap: 4 },
  warn: { backgroundColor: colors.yellowBg, borderColor: colors.yellow },
  warnText: { color: colors.text, lineHeight: 20 },
  gain: { backgroundColor: colors.okBg, borderColor: colors.ok },
  gainTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ok },
  gainRow: { color: colors.text, fontWeight: "700" },
  gauge: { borderWidth: 3, borderRadius: 18, padding: 16, gap: 8, backgroundColor: colors.surface },
  gaugeCaption: { color: colors.sub, fontWeight: "800", fontSize: 14 },
  gaugeBig: { fontFamily: fonts.display, fontSize: 46, lineHeight: 54 },
  track: { height: 22, borderRadius: 11, backgroundColor: colors.line, overflow: "hidden", flexDirection: "row" },
  zone: { height: 22 },
  fill: { position: "absolute", left: 0, top: 0, height: 22, borderRadius: 11 },
  legend: { flexDirection: "row", justifyContent: "space-between" },
  chips: { flexDirection: "row", gap: 8 },
  chip: { flex: 1, backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line, padding: 10, gap: 2 },
  board: { flex: 1, borderRadius: 8, borderWidth: 4, borderColor: colors.yellow, padding: 8, gap: 2, alignItems: "center" },
  boardK: { color: "#fff", fontSize: 11, fontWeight: "700" },
  boardV: { fontFamily: fonts.display, fontSize: 22, color: colors.yellow },
  chipV: { fontFamily: fonts.display, fontSize: 20 },
  rule: { gap: 6 },
  ruleTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.text },
  ruleText: { color: colors.text, fontSize: 15, lineHeight: 22 },
  label: { color: colors.sub, fontSize: 13, fontWeight: "700" },
  diary: { backgroundColor: colors.nightBg, borderColor: colors.nightBg },
  diaryText: { color: colors.text, lineHeight: 22, fontSize: 15 },
  alert: { backgroundColor: colors.brandBg, borderColor: colors.brand },
  alertHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  tag: { color: colors.brand, fontWeight: "900", fontSize: 13 },
  alertTitle: { fontFamily: fonts.display, color: colors.text, fontSize: 18, lineHeight: 23 },
  alertBody: { color: colors.text, lineHeight: 21 },
});
