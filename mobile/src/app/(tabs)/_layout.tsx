import * as Haptics from "expo-haptics";
import { Tabs } from "expo-router/tabs";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts } from "@/theme/colors";

/** 아래 탭 메뉴: 사무실 · 휴게실 · 복지몰 · 소식지 · 설정 */
const TABS: Record<string, { label: string; icon: string }> = {
  home: { label: "사무실", icon: "🏢" },
  breakroom: { label: "휴게실", icon: "☕" },
  shop: { label: "복지몰", icon: "🛍️" },
  news: { label: "소식지", icon: "📰" },
  settings: { label: "설정", icon: "⚙️" },
};

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }} tabBar={(p) => <UnionTabBar {...p} />}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="breakroom" />
      <Tabs.Screen name="shop" />
      <Tabs.Screen name="news" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

function UnionTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === i;
        const onPress = () => {
          const e = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !e.defaultPrevented) {
            Haptics.selectionAsync().catch(() => {});
            navigateToTab(route.key);
          }
        };
        return <TabButton key={route.key} label={tab.label} icon={tab.icon} focused={focused} onPress={onPress} />;
      })}
    </View>
  );
}

/** 고르면 아이콘이 통 튀어 오르는 탭 버튼 */
function TabButton({ label, icon, focused, onPress }: { label: string; icon: string; focused: boolean; onPress: () => void }) {
  const lift = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(lift, { toValue: focused ? 1 : 0, friction: 4, tension: 140, useNativeDriver: true }).start();
  }, [focused, lift]);

  return (
    <Pressable onPress={onPress} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={label}>
      <Animated.View
        style={[
          styles.iconWrap,
          focused && styles.iconOn,
          {
            transform: [
              { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
              { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) },
            ],
          },
        ]}
      >
        <Text style={styles.icon}>{icon}</Text>
      </Animated.View>
      <Text style={[styles.label, focused && styles.labelOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderTopWidth: 1.5,
    borderTopColor: colors.line,
    paddingTop: 6,
  },
  tab: { flex: 1, alignItems: "center", gap: 2 },
  iconWrap: { width: 44, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  iconOn: { backgroundColor: colors.brandBg },
  icon: { fontSize: 20 },
  label: { fontSize: 12, color: colors.sub, fontWeight: "700" },
  labelOn: { color: colors.brand, fontFamily: fonts.display, fontWeight: "400", fontSize: 13 },
});
