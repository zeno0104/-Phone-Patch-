import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { ThumbArt } from "@/components/Thumb";
import { Card, Title } from "@/components/ui";
import { loadOffice } from "@/lib/union";
import { SHOP, type ShopItem, type Welfare, buy, equip, getWelfare, leavesEarned, useLeave } from "@/lib/welfare";
import { dayKey } from "@/lib/time";
import { colors, fonts } from "@/theme/colors";

/** 복지몰: 복지포인트로 꾸미기 아이템, 엄지 연차 */
export default function Shop() {
  const [w, setW] = useState<Welfare | null>(null);
  const [noDispute, setNoDispute] = useState(0);
  const [msg, setMsg] = useState("");

  const refresh = useCallback(async () => {
    setW(await getWelfare());
    setNoDispute((await loadOffice()).noDisputeDays);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  if (!w) return <Screen><View /></Screen>;
  const earned = leavesEarned(noDispute);
  const left = Math.max(0, earned - w.leaves.length);
  const onLeave = w.leaves.includes(dayKey(Date.now()));

  const onBuy = async (it: ShopItem) => {
    if (w.owned.includes(it.id)) {
      const on = w.equipped[it.kind] === it.value;
      await equip(it.kind, on ? undefined : it.value);
      setMsg(on ? `${it.name} 벗음` : `${it.name} 착용!`);
    } else if (await buy(it)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setMsg(`${it.name} 구매 완료! 바로 착용했어요.`);
    } else {
      setMsg("포인트가 부족해요. 협약을 지키면 쌓여요.");
    }
    refresh();
  };

  const onLeaveTap = async () => {
    if (await useLeave(noDispute)) {
      setMsg("오늘은 엄지 연차! 법정근로가 절반으로 줄었어요. 잘 쉬면 내일 휴가 수당 +100P");
      refresh();
    }
  };

  return (
    <Screen scroll footer={<PrimaryButton title="닫기" variant="ghost" onPress={() => router.back()} />}>
      <Title>엄지 복지몰</Title>

      <View style={styles.wallet}>
        <Text style={styles.walletLabel}>복지포인트</Text>
        <Text style={styles.walletNum}>{w.points.toLocaleString("ko-KR")}P</Text>
      </View>
      {msg ? <Text style={styles.msg}>{msg}</Text> : null}

      <Card>
        <Text style={styles.label}>엄지 연차 (무분규 7일마다 1일 · 근로기준법 제60조 패러디)</Text>
        <Title size={22}>남은 연차 {left}일</Title>
        <Text style={styles.small}>
          무분규 누적 {noDispute}일 · 다음 연차까지 {7 - (noDispute % 7)}일. 연차를 쓰면 오늘 법정근로가 절반이 돼요.
        </Text>
        <PrimaryButton
          title={onLeave ? "오늘은 연차 중" : left > 0 ? "오늘 연차 쓰기" : "아직 연차가 없어요"}
          variant="mint"
          disabled={onLeave || left === 0}
          onPress={onLeaveTap}
        />
      </Card>

      <Text style={styles.section}>꾸미기</Text>
      <View style={styles.grid}>
        {SHOP.map((it) => {
          const owned = w.owned.includes(it.id);
          const on = w.equipped[it.kind] === it.value;
          return (
            <Pressable key={it.id} onPress={() => onBuy(it)} style={[styles.item, on && styles.itemOn]} accessibilityRole="button">
              <View style={styles.preview}>
                {it.kind === "band" ? <ThumbArt band="단결" bandColor={it.value} size={44} /> : null}
                {it.kind === "sign" ? <ThumbArt sign={it.value} size={48} /> : null}
                {it.kind === "board" ? <View style={[styles.board, { backgroundColor: it.value }]} /> : null}
              </View>
              <Text style={styles.itemName}>{it.name}</Text>
              <Text style={[styles.price, owned && { color: colors.ok }]}>{on ? "착용 중" : owned ? "보유 · 탭해서 착용" : `${it.price}P`}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.section}>포인트 내역</Text>
      <Card>
        {w.log.length === 0 ? (
          <Text style={styles.small}>아직 내역이 없어요. 휴게실 프로그램, 정시 퇴근, 무분규 하루로 쌓여요.</Text>
        ) : (
          w.log.slice(0, 20).map((l) => (
            <View key={l.id + l.at} style={styles.logRow}>
              <Text style={styles.logNote} numberOfLines={1}>{l.note}</Text>
              <Text style={[styles.logAmt, { color: l.amount >= 0 ? colors.ok : colors.sub }]}>
                {l.amount >= 0 ? "+" : ""}
                {l.amount}P
              </Text>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wallet: { backgroundColor: colors.board, borderRadius: 10, borderWidth: 5, borderColor: colors.yellow, padding: 14, alignItems: "center" },
  walletLabel: { color: "#fff", fontSize: 13 },
  walletNum: { fontFamily: fonts.display, color: colors.yellow, fontSize: 40 },
  msg: { color: colors.ok, fontWeight: "800", textAlign: "center" },
  label: { color: colors.sub, fontSize: 12, fontWeight: "700" },
  small: { color: colors.sub, fontSize: 13, lineHeight: 19 },
  section: { fontFamily: fonts.display, fontSize: 20, color: colors.text, marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 },
  item: { width: "48.5%", backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1.5, borderColor: colors.line, padding: 10, alignItems: "center", gap: 4 },
  itemOn: { borderColor: colors.ok, backgroundColor: colors.okBg },
  preview: { height: 66, justifyContent: "center", alignItems: "center" },
  board: { width: 70, height: 44, borderRadius: 4, borderWidth: 4, borderColor: colors.yellow },
  itemName: { color: colors.text, fontWeight: "800", fontSize: 14, textAlign: "center" },
  price: { color: colors.brand, fontWeight: "800", fontSize: 13 },
  logRow: { flexDirection: "row", gap: 10, paddingVertical: 3 },
  logNote: { flex: 1, color: colors.text, fontSize: 14 },
  logAmt: { fontWeight: "800", fontVariant: ["tabular-nums"] },
});
