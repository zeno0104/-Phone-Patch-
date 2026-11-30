import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Title } from "@/components/ui";
import { getCravingApps, saveCravingApps } from "@/lib/storage";
import { type AppUsage, formatMinutes, getAppLabels, getRecentAppUsage } from "@/lib/usage";
import { colors } from "@/theme/colors";

/** ③ 갈망 앱 고르기: 최근 7일 많이 쓴 순서, 여러 개 선택 (설정에서 다시 들어와도 씀) */
export default function PickApps() {
  const [apps, setApps] = useState<AppUsage[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      const [recent, saved] = await Promise.all([getRecentAppUsage().catch(() => []), getCravingApps()]);
      // 전에 골랐지만 최근 7일 기록이 없는 앱도 목록에 남겨서 뺄 수 있게 한다
      const missing = saved.filter((p) => !recent.some((a) => a.packageName === p));
      const labels = getAppLabels(missing);
      setApps([...recent, ...missing.map((p) => ({ packageName: p, label: labels[p] ?? p, avgMinPerDay: -1 }))]);
      setSelected(new Set(saved));
    })();
  }, []);

  const toggle = (pkg: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(pkg)) next.delete(pkg);
      else next.add(pkg);
      return next;
    });
  };

  const onNext = async () => {
    await saveCravingApps([...selected]);
    router.push("/bargain");
  };

  return (
    <Screen
      step="2 / 4"
      footer={
        <PrimaryButton
          title={selected.size > 0 ? `${selected.size}개 선택 · 다음` : "하나 이상 골라 주세요"}
          onPress={onNext}
          disabled={selected.size === 0}
        />
      }
    >
      <View>
        <Title>엄지를 혹사시키는{"\n"}사업장을 신고해 주세요</Title>
        <Text style={styles.sub}>최근 7일 많이 쓴 순서예요. 여기서 고른 앱의 근로시간만 노조가 셉니다.</Text>
      </View>

      {apps === null ? (
        <ActivityIndicator color={colors.brand} />
      ) : apps.length === 0 ? (
        <Text style={styles.sub}>아직 사용 기록이 없어요. 폰을 조금 쓰고 나면 여기에 앱이 나타나요.</Text>
      ) : (
        <FlatList
          data={apps}
          keyExtractor={(item) => item.packageName}
          contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
          renderItem={({ item }) => {
            const on = selected.has(item.packageName);
            return (
              <Pressable
                onPress={() => toggle(item.packageName)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={({ pressed }) => [styles.row, on && styles.rowOn, pressed && styles.pressed]}
              >
                <View style={[styles.check, on && styles.checkOn]}>
                  {on ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
                <Text style={styles.label} numberOfLines={1}>{item.label}</Text>
                <Text style={styles.min}>{item.avgMinPerDay < 0 ? "최근 기록 없음" : item.avgMinPerDay === 0 ? "하루 1분 미만" : `하루 ${formatMinutes(item.avgMinPerDay)}`}</Text>
              </Pressable>
            );
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sub: { color: colors.sub, marginTop: 6, lineHeight: 20 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 58,
  },
  rowOn: { borderColor: colors.brand, backgroundColor: colors.brandBg },
  pressed: { transform: [{ scale: 0.98 }] },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  checkOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  checkMark: { color: colors.onBrand, fontWeight: "900", fontSize: 13 },
  label: { flex: 1, color: colors.text, fontSize: 16, fontWeight: "600" },
  min: { color: colors.sub },
});
