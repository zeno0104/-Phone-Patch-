import * as Haptics from "expo-haptics";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Swarm } from "@/components/Swarm";
import { Thumb, ThumbArt } from "@/components/Thumb";
import { Card, Title } from "@/components/ui";
import { COLOR_NAMES, type GearItem, type GearKind, type Look, SHOP, SIGN_TEXTS } from "@/lib/gear";
import { dayKey } from "@/lib/time";
import { loadOffice } from "@/lib/union";
import { type Welfare, buyGear, getWelfare, leavesEarned, setGear, setSignText, useLeave } from "@/lib/welfare";
import { colors, fonts } from "@/theme/colors";

/** 복지몰: 복지포인트로 엄지 옷 사기 (한 번 사면 색은 무료로 바꾸기), 엄지 연차 */
export default function Shop() {
  const [w, setW] = useState<Welfare | null>(null);
  const [noDispute, setNoDispute] = useState(0);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState<GearKind | null>(null);
  const [swarm, setSwarm] = useState(0);

  const refresh = useCallback(async () => {
    setW(await getWelfare());
    setNoDispute((await loadOffice()).noDisputeDays);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  if (!w) return <Screen tab><View /></Screen>;
  const earned = leavesEarned(noDispute);
  const left = Math.max(0, earned - w.leaves.length);
  const onLeave = w.leaves.includes(dayKey(Date.now()));

  const onTap = async (it: GearItem) => {
    if (w.owned.includes(it.kind)) {
      setOpen(open === it.kind ? null : it.kind);
      return;
    }
    if (await buyGear(it)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setMsg(`${it.name} 구매 완료! 아래에서 색을 골라 보세요.`);
      setOpen(it.kind);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setMsg(`포인트가 ${it.price - w.points}P 부족해요. 쉬는 시간을 지키면 쌓여요.`);
    }
    refresh();
  };

  const pick = async (kind: GearKind, color: string | undefined) => {
    Haptics.selectionAsync().catch(() => {});
    await setGear(kind, color);
    refresh();
  };

  const openItem = open ? SHOP.find((s) => s.kind === open) : undefined;

  return (
    <Screen tab scroll overlay={<Swarm play={swarm} count={12} look={w.equipped} message="우리 엄지들 출동 준비 완료!" />}>
      <Title>엄지 복지몰</Title>

      <View style={styles.wallet}>
        <Thumb mood="calm" band="단결" look={w.equipped} size={74} />
        <View style={{ flex: 1 }}>
          <Text style={styles.walletLabel}>복지포인트</Text>
          <Text style={styles.walletNum}>{w.points.toLocaleString("ko-KR")}P</Text>
        </View>
      </View>
      <PrimaryButton title="우리 엄지들 출동 미리보기" variant="ghost" onPress={() => setSwarm((n) => n + 1)} />
      {msg ? <Text style={styles.msg}>{msg}</Text> : null}

      <View style={styles.grid}>
        {SHOP.map((it) => {
          const owned = w.owned.includes(it.kind);
          const wearing = !!w.equipped[it.kind];
          const preview: Look = { [it.kind]: w.equipped[it.kind] ?? it.palette[0], signText: w.equipped.signText };
          return (
            <Pressable
              key={it.kind}
              onPress={() => onTap(it)}
              style={({ pressed }) => [styles.item, open === it.kind && styles.itemOpen, pressed && { transform: [{ scale: 0.96 }] }]}
              accessibilityRole="button"
            >
              <View style={styles.preview}>
                {it.kind === "board" ? (
                  <View style={[styles.board, { backgroundColor: preview.board }]} />
                ) : (
                  <ThumbArt band={it.kind === "band" ? "단결" : null} look={preview} size={50} />
                )}
              </View>
              <Text style={styles.itemName}>{it.name}</Text>
              <Text style={styles.small}>{it.desc}</Text>
              <Text style={[styles.price, owned && { color: colors.ok }]}>
                {owned ? (wearing ? "착용 중 · 색 바꾸기" : "보유 · 탭해서 입기") : `${it.price}P`}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {openItem ? (
        <Card style={styles.picker}>
          <Text style={styles.section}>{openItem.name} 색 고르기 (무료)</Text>
          <View style={styles.swatches}>
            {openItem.palette.map((c) => {
              const on = w.equipped[openItem.kind] === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => pick(openItem.kind, c)}
                  style={[styles.swatch, { backgroundColor: c }, on && styles.swatchOn]}
                  accessibilityRole="button"
                  accessibilityLabel={COLOR_NAMES[c] ?? c}
                  accessibilityState={{ selected: on }}
                />
              );
            })}
          </View>
          {openItem.kind === "sign" ? (
            <>
              <Text style={styles.label}>피켓 글자</Text>
              <View style={styles.chips}>
                {SIGN_TEXTS.map((t) => (
                  <Pressable
                    key={t}
                    onPress={async () => {
                      await setSignText(t);
                      if (!w.equipped.sign) await setGear("sign", openItem.palette[0]);
                      refresh();
                    }}
                    style={[styles.chip, w.equipped.signText === t && styles.chipOn]}
                  >
                    <Text style={[styles.chipText, w.equipped.signText === t && { color: "#fff" }]}>{t}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
          <PrimaryButton
            title={w.equipped[openItem.kind] ? `${openItem.name} 벗기` : `${openItem.name} 입기`}
            variant="ghost"
            onPress={() => pick(openItem.kind, w.equipped[openItem.kind] ? undefined : openItem.palette[0])}
          />
        </Card>
      ) : null}

      <Card>
        <Text style={styles.label}>엄지 연차 (싸움 없는 날 7일마다 1일)</Text>
        <Title size={22}>남은 연차 {left}일</Title>
        <Text style={styles.small}>
          무분규 누적 {noDispute}일 · 다음 연차까지 {7 - (noDispute % 7)}일. 연차를 쓰면 오늘 기본 시간이 절반이 돼요.
        </Text>
        <PrimaryButton
          title={onLeave ? "오늘은 연차 중" : left > 0 ? "오늘 연차 쓰기" : "아직 연차가 없어요"}
          variant="mint"
          disabled={onLeave || left === 0}
          onPress={async () => {
            if (await useLeave(noDispute)) {
              setMsg("오늘은 엄지 연차! 잘 쉬면 내일 휴가 수당 +100P");
              refresh();
            }
          }}
        />
      </Card>

      <Text style={styles.section}>포인트 내역</Text>
      <Card>
        {w.log.length === 0 ? (
          <Text style={styles.small}>아직 내역이 없어요. 휴게실 프로그램, 정시 퇴근, 싸움 없는 하루로 쌓여요.</Text>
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
  wallet: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.board, borderRadius: 12, borderWidth: 5, borderColor: colors.yellow, padding: 12 },
  walletLabel: { color: "#fff", fontSize: 13 },
  walletNum: { fontFamily: fonts.display, color: colors.yellow, fontSize: 38 },
  msg: { color: colors.ok, fontWeight: "800", textAlign: "center" },
  label: { color: colors.sub, fontSize: 12, fontWeight: "700" },
  small: { color: colors.sub, fontSize: 12, lineHeight: 17, textAlign: "center" },
  section: { fontFamily: fonts.display, fontSize: 19, color: colors.text },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 },
  item: { width: "31.5%", backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1.5, borderColor: colors.line, padding: 8, alignItems: "center", gap: 2 },
  itemOpen: { borderColor: colors.brand, backgroundColor: colors.brandBg },
  preview: { height: 66, justifyContent: "center", alignItems: "center" },
  board: { width: 58, height: 38, borderRadius: 4, borderWidth: 4, borderColor: colors.yellow },
  itemName: { color: colors.text, fontWeight: "900", fontSize: 15 },
  price: { color: colors.brand, fontWeight: "800", fontSize: 12, textAlign: "center" },
  picker: { borderColor: colors.brand, gap: 10 },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: colors.line },
  swatchOn: { borderWidth: 4, borderColor: colors.text, transform: [{ scale: 1.12 }] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, paddingVertical: 7 },
  chipOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { color: colors.text, fontSize: 14, fontWeight: "700" },
  logRow: { flexDirection: "row", gap: 10, paddingVertical: 3 },
  logNote: { flex: 1, color: colors.text, fontSize: 14 },
  logAmt: { fontWeight: "800", fontVariant: ["tabular-nums"] },
});
