import { useEffect, useId, useRef } from "react";
import { AccessibilityInfo, Animated, Easing } from "react-native";
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect, Text as SvgText } from "react-native-svg";
import { type Look, darker, isLight } from "@/lib/gear";

export type ThumbMood = "calm" | "shout" | "cry" | "sly" | "hurt";

const SK = "#F3C39F";
const SD = "#D89A72";
const NL = "#FFE7D6";
const INK = "#2A1D18";
const RED = "#D7261E";

function Face({ mood }: { mood: ThumbMood }) {
  const line = { stroke: INK, strokeWidth: 3, strokeLinecap: "round" as const, fill: "none" };
  switch (mood) {
    case "shout":
      return (
        <>
          <Circle cx={42} cy={66} r={3.5} fill={INK} />
          <Circle cx={58} cy={66} r={3.5} fill={INK} />
          <Path d="M36 58l10 4M64 58l-10 4" {...line} />
          <Ellipse cx={50} cy={80} rx={6} ry={7} fill={INK} />
        </>
      );
    case "cry":
      return (
        <>
          <Path d="M38 66q4-4 8 0M54 66q4-4 8 0" {...line} />
          <Path d="M40 70q-2 8 1 12M60 70q2 8-1 12" {...line} stroke="#5AB8FF" />
          <Path d="M44 80q6 5 12 0" {...line} />
        </>
      );
    case "sly":
      return (
        <>
          <Path d="M37 66h9M54 66h9" {...line} />
          <Path d="M42 80q8 3 14-3" {...line} />
        </>
      );
    case "hurt":
      return (
        <>
          <Path d="M38 64l7 4M38 68l7-4M55 64l7 4M55 68l7-4" {...line} strokeWidth={2.5} />
          <Path d="M44 82q6-4 12 0" {...line} />
        </>
      );
    default:
      return (
        <>
          <Circle cx={42} cy={66} r={3.5} fill={INK} />
          <Circle cx={58} cy={66} r={3.5} fill={INK} />
          <Path d="M44 79q6 4 12 0" {...line} />
        </>
      );
  }
}

type ArtProps = {
  mood?: ThumbMood;
  /** 머리띠 글자. null이면 머리띠 없음 */
  band?: string | null;
  /** 피켓 글자 */
  sign?: string;
  /** 넥타이 (사장, 검지 반장) */
  tie?: boolean;
  /** 머리띠 색 (복지몰) */
  bandColor?: string;
  /** 깁스 (산재) */
  cast?: boolean;
  /** 복지몰에서 산 옷. 주면 머리띠 색·피켓·모자·조끼·뱃지를 여기서 가져온다 */
  look?: Look;
  size: number;
};

/** 엄지 노동자 그림. Kotlin ThumbView와 같은 좌표 (가로 100, 세로 0~124) */
export function ThumbArt({ mood = "calm", band = "단결", sign, tie, cast, size, bandColor, look }: ArtProps) {
  const clip = `body${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const bandFill = bandColor ?? look?.band ?? RED;
  const signText = sign ?? (look?.sign ? (look.signText ?? "멈춰!") : undefined);
  const signFill = look?.sign ?? "#FFFFFF";
  const signInk = isLight(signFill) ? RED : "#FFFFFF";
  const hat = look?.hat;
  const vest = look?.vest;
  const badge = look?.badge;
  return (
    <Svg width={size} height={size * 1.24} viewBox="0 0 100 124">
      <Defs>
        <ClipPath id={clip}>
          <Rect x={22} y={22} width={56} height={94} rx={28} />
        </ClipPath>
      </Defs>
      {signText ? (
        <G>
          <Rect x={66} y={6} width={4} height={70} fill="#8A5A3A" />
          <Rect x={52} y={0} width={46} height={28} rx={2} fill={signFill} stroke={INK} strokeWidth={2} />
          <SvgText x={75} y={18} textAnchor="middle" fontSize={signText.length > 4 ? 8.5 : 10} fontWeight="900" fill={signInk}>
            {signText}
          </SvgText>
        </G>
      ) : null}
      <Ellipse cx={50} cy={116} rx={26} ry={4} fill={INK} opacity={0.15} />
      <Rect x={22} y={22} width={56} height={94} rx={28} fill={SK} />
      <Path d="M26 104q24 10 48 0" stroke={SD} strokeWidth={2.5} fill="none" />
      {vest ? (
        <G clipPath={`url(#${clip})`}>
          <Rect x={18} y={88} width={64} height={36} fill={vest} />
          <Path d="M41 88l9 12 9-12z" fill={SK} />
          <Rect x={18} y={105} width={64} height={4} fill={isLight(vest) ? "#9CA3AF" : "#F5F5F0"} opacity={0.9} />
        </G>
      ) : null}
      <Rect x={30} y={26} width={40} height={22} rx={11} fill={NL} stroke={SD} strokeWidth={1.5} />
      {band ? (
        <G>
          <Rect x={22} y={44} width={56} height={11} rx={3} fill={bandFill} />
          <SvgText x={50} y={53} textAnchor="middle" fontSize={9} fontWeight="900" fill={isLight(bandFill) ? INK : "#fff"}>
            {band}
          </SvgText>
        </G>
      ) : null}
      {hat ? (
        <G>
          <Path d="M21 36Q21 6 50 6Q79 6 79 36Z" fill={hat} />
          <Path d="M50 6Q34 8 30 34" stroke={darker(hat)} strokeWidth={1.5} fill="none" opacity={0.6} />
          <Rect x={8} y={31} width={50} height={7} rx={3.5} fill={darker(hat)} />
          <Circle cx={50} cy={7} r={3} fill={darker(hat)} />
        </G>
      ) : null}
      <Face mood={mood} />
      {tie && !vest ? <Path d="M47 96l3-4 3 4-3 14z" fill="#2B3A8F" /> : null}
      {badge ? (
        <G>
          <Circle cx={65} cy={96} r={7} fill={badge} stroke="#fff" strokeWidth={1.8} />
          <Path d="M65 91.5l1.3 2.8 3 .3-2.3 2 .7 3-2.7-1.6-2.7 1.6.7-3-2.3-2 3-.3z" fill={isLight(badge) ? RED : "#fff"} />
        </G>
      ) : null}
      {cast ? (
        <G>
          <Rect x={58} y={70} width={20} height={16} rx={3} fill="#fff" stroke="#bbb" />
          <Path d="M62 78h12M68 72v12" stroke={RED} strokeWidth={2.5} />
        </G>
      ) : null}
    </Svg>
  );
}

/**
 * 살아 있는 엄지: 소리칠 땐 들썩들썩, 울 땐 부르르, 평소엔 숨쉬기.
 * 기기의 '움직임 줄이기'가 켜져 있으면 멈춘다.
 */
export function Thumb(props: Omit<ArtProps, "size"> & { size?: number }) {
  const { size = 150, mood = "calm" } = props;
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      const fast = mood === "shout" ? 180 : mood === "cry" ? 90 : 900;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(t, { toValue: 1, duration: fast, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(t, { toValue: 0, duration: fast, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          Animated.delay(mood === "calm" ? 600 : 80),
        ]),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
      t.setValue(0);
    };
  }, [mood, t]);

  const transform =
    mood === "cry"
      ? [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-1.5, 1.5] }) }]
      : [
          { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, mood === "shout" ? -8 : -3] }) },
          { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ["0deg", mood === "shout" ? "-4deg" : "0deg"] }) },
        ];

  return (
    <Animated.View style={{ transform }} accessible accessibilityRole="image" accessibilityLabel="김엄지 위원장">
      <ThumbArt {...props} size={size} />
    </Animated.View>
  );
}
