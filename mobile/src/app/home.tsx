import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Thumb, ThumbArt } from "@/components/Thumb";
import { ShareCard } from "@/components/ShareCard";
import { Card, Quote, Title } from "@/components/ui";
import { DEFAULT_AGREEMENT, dailyMax, hours, weeklyLegal } from "@/lib/law";
import { getAgreement, getCravingApps, resetAll, saveAgreement } from "@/lib/storage";
import { type Office, loadOffice } from "@/lib/union";
import { canDrawOverlays, hasUsagePermission, openOverlaySettings, startWatcher } from "@/lib/usage";
import { type WelfareSummary, effectiveAgreement, resetWelfare, settleWelfare } from "@/lib/welfare";
import * as Haptics from "expo-haptics";
import { colors, fonts } from "@/theme/colors";

/** ⑥ 노조 사무실 (홈) */
export default function Home() {
  const [o, setO] = useState<Office | null>(null);
  const [usageOk, setUsageOk] = useState(true);
  const [overlayOk, setOverlayOk] = useState(true);
  const [showDev, setShowDev] = useState(false);
  const [wf, setWf] = useState<WelfareSummary | null>(null);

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

  if (!o) return <Screen><View /></Screen>;
  const a = o.agreement;
  const max = dailyMax(a);
  const scale = Math.max(max + 30, o.todayMin);
  const pct = (m: number) => `${Math.min(100, (m / scale) * 100)}%` as const;

  return (
    <Screen scroll>
      <View style={styles.top}>
        <View>
          <Text style={styles.small}>전국엄지노동조합</Text>
          <Title size={24}>노조 사무실</Title>
        </View>
        <Pressable onPress={() => setShowDev((v) => !v)} hitSlop={12} accessibilityRole="button">
          <Text style={styles.link}>설정</Text>
        </Pressable>
      </View>

      <View style={styles.hero}>
        <Thumb mood={o.mood} band="위원장" bandColor={wf?.equipped.band} sign={wf?.equipped.sign} size={96} />
        <Quote>{o.quote}</Quote>
      </View>

      {!usageOk ? (
        <Card style={styles.warn}>
          <Text style={styles.warnText}>근로시간 열람 허가가 꺼져 있어서 노조가 아무것도 못 보고 있어요.</Text>
          <PrimaryButton title="다시 허가하기" variant="ghost" onPress={() => router.push("/permission")} />
        </Card>
      ) : !overlayOk ? (
        <Card style={styles.warn}>
          <Text style={styles.warnText}>'다른 앱 위에 표시'를 켜야 요구서와 시위가 전달돼요.</Text>
          <PrimaryButton title="요구서 전달 허가하기" variant="ghost" onPress={openOverlaySettings} />
        </Card>
      ) : null}

      {/* 무분규 현판 */}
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

      <View
        style={[styles.board, wf?.equipped.board ? { backgroundColor: wf.equipped.board } : null]}
        accessible
        accessibilityLabel={`노사 무분규 누적 ${o.noDisputeDays}일`}
      >
        <Text style={styles.boardTitle}>노사 무분규</Text>
        <Text style={styles.boardNum}>
          {o.noDisputeDays}
          <Text style={styles.boardUnit}>일</Text>
        </Text>
        <Text style={styles.boardSub}>
          노사 합의 {o.agreementsTotal}회 · 오늘 {o.disputeToday ? "분규 발생" : "평화"}
        </Text>
        <Text style={styles.boardFoot}>안전제일 · 엄지제일</Text>
      </View>

      {wf ? (
        <Pressable onPress={() => router.push("/shop")} style={styles.wallet} accessibilityRole="button">
          <Text style={styles.walletText}>
            복지포인트 <Text style={styles.walletNum}>{wf.points.toLocaleString("ko-KR")}P</Text>
          </Text>
          <Text style={styles.walletText}>{wf.onLeave ? "오늘은 엄지 연차 중" : `연차 ${wf.leavesLeft}일`} ›</Text>
        </Pressable>
      ) : null}

      {wf ? (
        <Card style={styles.diary}>
          <Text style={styles.label}>엄지의 어젯밤 (저녁이 있는 삶)</Text>
          <Text style={styles.diaryText}>{wf.diary}</Text>
        </Card>
      ) : null}

      {/* 오늘 근로 현황 */}
      <Card>
        <Text style={styles.label}>오늘 엄지 근로</Text>
        <Title size={30}>{hours(o.todayMin)}</Title>
        <View style={styles.track}>
          <View style={[styles.zone, { width: pct(a.dailyLegalMin), backgroundColor: colors.okBg }]} />
          <View style={[styles.zone, { width: pct(max - a.dailyLegalMin), backgroundColor: colors.yellowBg }]} />
          <View style={[styles.fill, { width: pct(o.todayMin), backgroundColor: o.todayMin > max ? colors.brand : o.todayMin > a.dailyLegalMin ? "#E0A100" : colors.ok }]} />
        </View>
        <View style={styles.legend}>
          <Text style={styles.small}>법정 {hours(a.dailyLegalMin)}</Text>
          <Text style={styles.small}>상한 {hours(max)}</Text>
        </View>
        <View style={styles.stats}>
          <Stat k="이번 주" v={`${hours(o.weekMin)} / ${hours(weeklyLegal(a))}`} />
          <Stat k="잠금 해제" v={`${o.unlocksToday} / ${a.unlockLimit}회`} />
          <Stat k="오늘 휴게" v={`${o.restsToday}회`} />
        </View>
      </Card>

      {/* 노조 게시판 */}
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

      <View style={styles.tiles}>
        <Tile title="노조 휴게실" onPress={() => router.push("/breakroom")} />
        <Tile title="노조 소식지" onPress={() => router.push("/news")} />
      </View>
      <View style={styles.tiles}>
        <Tile title="야간근로 명세서" onPress={() => router.push("/slip")} />
        <Tile title="복지몰" onPress={() => router.push("/shop")} />
      </View>
      <View style={styles.tiles}>
        <Tile title="단체협약서" onPress={() => router.push("/agreement")} />
      </View>

      {showDev ? (
        <Card>
          <Text style={styles.label}>설정</Text>
          <PrimaryButton title="신고 사업장(갈망 앱) 바꾸기" variant="ghost" onPress={() => router.push("/pick-apps")} />
          <PrimaryButton title="재교섭 (협약 바꾸기)" variant="ghost" onPress={() => router.push("/bargain")} />
          <Text style={[styles.label, { marginTop: 8 }]}>개발용</Text>
          <PrimaryButton
            title="투쟁 1분 간격으로 시험하기"
            variant="ghost"
            onPress={async () => {
              const t = { ...(await getAgreement()), restMin: 1, stepMin: 1 };
              await saveAgreement(t);
              startWatcher(await getCravingApps(), t);
              refresh();
            }}
          />
          <PrimaryButton
            title="하루 근로 1분으로 시험 (연장·성명서)"
            variant="ghost"
            onPress={async () => {
              const t = { ...(await getAgreement()), dailyLegalMin: 1, overtimeMin: 1 };
              await saveAgreement(t);
              startWatcher(await getCravingApps(), t);
              refresh();
            }}
          />
          <PrimaryButton
            title="야간근로를 지금부터로 시험"
            variant="ghost"
            onPress={async () => {
              const d = new Date();
              const pad = (n: number) => String(n).padStart(2, "0");
              const startM = d.getHours() * 60 + (d.getMinutes() < 30 ? 0 : 30);
              const endM = (startM + 120) % 1440;
              const t = {
                ...(await getAgreement()),
                nightStart: `${pad(Math.floor(startM / 60))}:${pad(startM % 60)}`,
                nightEnd: `${pad(Math.floor(endM / 60))}:${pad(endM % 60)}`,
              };
              await saveAgreement(t);
              startWatcher(await getCravingApps(), t);
              refresh();
            }}
          />
          <PrimaryButton
            title="협약을 기본값으로 되돌리기"
            variant="ghost"
            onPress={async () => {
              const t = { ...DEFAULT_AGREEMENT, signature: (await getAgreement()).signature, signedAt: (await getAgreement()).signedAt };
              await saveAgreement(t);
              startWatcher(await getCravingApps(), t);
              refresh();
            }}
          />
          <PrimaryButton
            title="처음부터 다시 (모든 기록 삭제)"
            variant="ghost"
            onPress={async () => {
              await resetAll();
              await resetWelfare();
              router.replace("/welcome");
            }}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.small}>{k}</Text>
      <Text style={styles.statV}>{v}</Text>
    </View>
  );
}

function Tile({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.97 }] }]}>
      <Text style={styles.tileText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  small: { color: colors.sub, fontSize: 12 },
  link: { color: colors.sub, fontWeight: "700" },
  hero: { flexDirection: "row", alignItems: "center", gap: 4 },
  warn: { backgroundColor: colors.yellowBg, borderColor: colors.yellow },
  warnText: { color: colors.text, lineHeight: 20 },
  board: { backgroundColor: colors.board, borderWidth: 6, borderColor: colors.yellow, borderRadius: 6, padding: 14, alignItems: "center" },
  boardTitle: { fontFamily: fonts.display, color: "#fff", fontSize: 20 },
  boardNum: { fontFamily: fonts.display, color: colors.yellow, fontSize: 64, lineHeight: 72 },
  boardUnit: { fontSize: 28 },
  boardSub: { color: "#fff", fontSize: 13 },
  boardFoot: { color: "#fff", opacity: 0.7, fontSize: 12, marginTop: 2 },
  label: { color: colors.sub, fontSize: 13, fontWeight: "700" },
  track: { height: 18, borderRadius: 4, backgroundColor: colors.line, overflow: "hidden", flexDirection: "row" },
  zone: { height: 18 },
  fill: { position: "absolute", left: 0, top: 0, height: 18, borderRadius: 4 },
  legend: { flexDirection: "row", justifyContent: "space-between" },
  stats: { flexDirection: "row", gap: 8, marginTop: 4 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: 8, padding: 8, gap: 2 },
  statV: { color: colors.text, fontWeight: "800", fontSize: 13 },
  alert: { backgroundColor: colors.brandBg, borderColor: colors.brand },
  alertHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  tag: { color: colors.brand, fontWeight: "900", fontSize: 13 },
  alertTitle: { fontFamily: fonts.display, color: colors.text, fontSize: 18, lineHeight: 23 },
  alertBody: { color: colors.text, lineHeight: 21 },
  tiles: { flexDirection: "row", gap: 10 },
  gain: { backgroundColor: colors.okBg, borderColor: colors.ok },
  gainTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ok },
  gainRow: { color: colors.text, fontWeight: "700" },
  wallet: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.yellowBg, borderRadius: 10, borderWidth: 1.5, borderColor: colors.yellow, paddingHorizontal: 14, paddingVertical: 12 },
  walletText: { color: colors.text, fontWeight: "700" },
  walletNum: { fontFamily: fonts.display, fontSize: 18, color: colors.text },
  diary: { backgroundColor: colors.nightBg, borderColor: colors.nightBg },
  diaryText: { color: colors.text, lineHeight: 22, fontSize: 15 },
  tile: { flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: colors.line, paddingVertical: 18, alignItems: "center", backgroundColor: colors.paper },
  tileText: { fontFamily: fonts.display, fontSize: 17, color: colors.text },
});
