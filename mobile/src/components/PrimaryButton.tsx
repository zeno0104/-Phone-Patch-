import { useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";

type Props = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  /** primary = 투쟁 빨강, mint = 협약 준수 초록, night = 야간, ghost = 테두리만 */
  variant?: "primary" | "mint" | "night" | "ghost";
};

const PALETTE = {
  primary: { bg: colors.brand, band: colors.brandDark, text: colors.onBrand },
  mint: { bg: colors.ok, band: "#116B42", text: "#FFFFFF" },
  night: { bg: colors.night, band: "#25286A", text: "#FFFFFF" },
  ghost: { bg: colors.surface, band: colors.line, text: colors.sub },
} as const;

/**
 * 눌리는 사탕 버튼. 아래에 진한 띠가 있고, 누르면 띠 높이만큼 내려가며 살짝 찌그러졌다가
 * 손을 떼면 스프링으로 튀어 오른다.
 */
export function PrimaryButton({ title, onPress, disabled = false, variant = "primary" }: Props) {
  const press = useRef(new Animated.Value(0)).current;
  const p = PALETTE[variant];

  const to = (v: number) =>
    Animated.spring(press, { toValue: v, useNativeDriver: true, speed: 40, bounciness: v === 0 ? 14 : 0 }).start();

  const style = {
    transform: [
      { translateY: press.interpolate({ inputRange: [0, 1], outputRange: [0, 4] }) },
      { scaleX: press.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) },
      { scaleY: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) },
    ],
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => to(1)}
      onPressOut={() => to(0)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={disabled ? styles.disabled : undefined}
    >
      <View style={[styles.band, { backgroundColor: p.band }]}>
        <Animated.View
          style={[styles.btn, { backgroundColor: p.bg }, variant === "ghost" && styles.ghost, style]}
        >
          <Text style={[styles.text, { color: p.text }]}>{title}</Text>
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  band: { borderRadius: 14, paddingBottom: 4 },
  btn: {
    height: 54,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  ghost: { borderWidth: 1.5, borderColor: colors.line },
  disabled: { opacity: 0.4 },
  text: { fontSize: 17, fontWeight: "700" },
});
