import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { ThumbArt } from "@/components/Thumb";
import { type Look, SIGN_TEXTS } from "@/lib/gear";
import { colors, fonts } from "@/theme/colors";

type Props = {
  /** 이 숫자가 바뀔 때마다 한 번 몰려온다 (0이면 안 함) */
  play: number;
  /** 몰려오는 엄지 수 */
  count?: number;
  look?: Look;
  /** 가운데 아래 작은 글씨 */
  message?: string;
  onDone?: () => void;
};

type Spot = { fromX: number; fromY: number; x: number; y: number; size: number; delay: number; shout: boolean; sign?: string };

// 같은 배치가 매번 나오게 하는 간단한 난수
const rand = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

function layout(count: number, w: number, h: number, signText?: string): Spot[] {
  const spots: Spot[] = [];
  const perRow = 4;
  const rows = Math.ceil(count / perRow);
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    // 뒤쪽 줄은 작고 위에, 앞쪽 줄은 크고 아래에 (원근)
    const depth = rows === 1 ? 1 : row / (rows - 1);
    const size = w * (0.17 + depth * 0.09);
    const x = ((col + 0.5) / perRow) * w - size / 2 + (rand(i, 1) - 0.5) * size * 0.6 + (row % 2 ? size * 0.3 : 0);
    const y = h * (0.38 + depth * 0.4) - size * 1.24 + (rand(i, 2) - 0.5) * 20;
    const side = i % 3;
    spots.push({
      fromX: side === 0 ? -size * 1.5 : side === 1 ? w + size * 0.5 : x,
      fromY: side === 2 ? h + size : y + (rand(i, 3) - 0.5) * 80,
      x,
      y,
      size,
      delay: rand(i, 4) * 0.45,
      shout: i % 3 === 0,
      sign: i % 4 === 1 ? (signText ?? SIGN_TEXTS[i % SIGN_TEXTS.length]) : undefined,
    });
  }
  return spots;
}

/**
 * 엄지 군단: 화면 양옆과 아래에서 엄지들이 우르르 몰려와 "멈춰!"를 외치고 3초 뒤 흩어진다.
 * 터치는 그대로 통과된다 (pointerEvents="none"). '움직임 줄이기'가 켜져 있으면 건너뛴다.
 */
export function Swarm({ play, count = 14, look, message, onDone }: Props) {
  const { width, height } = useWindowDimensions();
  const [on, setOn] = useState(false);
  const t = useRef(new Animated.Value(0)).current; // 0→1 몰려옴, 1→2 흩어짐
  const bob = useRef(new Animated.Value(0)).current;
  const big = useRef(new Animated.Value(0)).current;
  const spots = useMemo(() => layout(count, width, height, look?.sign ? look.signText : undefined), [count, width, height, look]);

  useEffect(() => {
    if (!play) return;
    let cancelled = false;
    let bobLoop: Animated.CompositeAnimation | null = null;
    const timers: ReturnType<typeof setTimeout>[] = [];

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        onDone?.();
        return;
      }
      setOn(true);
      t.setValue(0);
      big.setValue(0);
      bobLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(bob, { toValue: 1, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(bob, { toValue: 0, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        ]),
      );
      bobLoop.start();
      // 다다다닥 발소리
      [0, 180, 360, 540, 720].forEach((ms) =>
        timers.push(setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}), ms)),
      );
      timers.push(setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}), 900));

      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: 1300, easing: Easing.linear, useNativeDriver: true }),
        Animated.delay(2600),
        Animated.timing(t, { toValue: 2, duration: 550, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]).start(() => {
        bobLoop?.stop();
        if (cancelled) return;
        setOn(false);
        onDone?.();
      });
      Animated.sequence([
        Animated.delay(800),
        Animated.spring(big, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
        Animated.delay(2400),
        Animated.timing(big, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    });

    return () => {
      cancelled = true;
      bobLoop?.stop();
      timers.forEach(clearTimeout);
    };
    // play가 바뀔 때만 다시 시작
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play]);

  if (!on) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {spots.map((s, i) => {
        const a = s.delay;
        const b = Math.min(1, s.delay + 0.5);
        const translateX = t.interpolate({ inputRange: [0, a, b, 1, 2], outputRange: [s.fromX, s.fromX, s.x, s.x, s.x], extrapolate: "clamp" });
        const translateY = t.interpolate({ inputRange: [0, a, b, 1, 2], outputRange: [s.fromY, s.fromY, s.y, s.y, height + s.size], extrapolate: "clamp" });
        const jump = bob.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [0, -s.size * 0.12] : [-s.size * 0.12, 0] });
        const tilt = bob.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? ["-7deg", "7deg"] : ["7deg", "-7deg"] });
        return (
          <Animated.View key={i} style={[styles.abs, { transform: [{ translateX }, { translateY }] }]}>
            <Animated.View style={{ transform: [{ translateY: jump }, { rotate: tilt }] }}>
              <ThumbArt mood={s.shout || s.sign ? "shout" : "calm"} band="단결" look={look} sign={s.sign} size={s.size} />
            </Animated.View>
            {s.shout ? (
              <Animated.View style={[styles.bubble, { transform: [{ scale: big }] }]}>
                <Text style={styles.bubbleText}>멈춰!</Text>
              </Animated.View>
            ) : null}
          </Animated.View>
        );
      })}
      <Animated.View
        style={[
          styles.center,
          {
            top: height * 0.16,
            opacity: big,
            transform: [
              { scale: big.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) },
              { translateX: bob.interpolate({ inputRange: [0, 1], outputRange: [-4, 4] }) },
            ],
          },
        ]}
      >
        <Text style={styles.big}>멈춰!!</Text>
        {message ? <Text style={styles.msg}>{message}</Text> : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: "absolute", left: 0, top: 0, alignItems: "center" },
  bubble: {
    position: "absolute",
    top: -26,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.text,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  bubbleText: { fontFamily: fonts.display, color: colors.brand, fontSize: 16 },
  center: { position: "absolute", left: 0, right: 0, alignItems: "center", gap: 8 },
  big: {
    fontFamily: fonts.display,
    fontSize: 88,
    color: colors.brand,
    textShadowColor: "#fff",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  msg: {
    backgroundColor: "rgba(28,23,22,0.85)",
    color: "#fff",
    fontWeight: "800",
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    overflow: "hidden",
  },
});
