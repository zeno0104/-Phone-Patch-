import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { PanResponder, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { AgreementDoc } from "@/components/AgreementDoc";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Title } from "@/components/ui";
import { type Agreement, DEFAULT_AGREEMENT } from "@/lib/law";
import { getAgreement, getCravingApps, saveAgreement, setOnboarded } from "@/lib/storage";
import { startWatcher } from "@/lib/usage";
import { colors } from "@/theme/colors";

// 서명 칸 좌표계 (화면 크기와 상관없이 이 크기로 저장)
const PAD_W = 320;
const PAD_H = 130;

/** ④ 협약서 검토 + 손가락 서명 → 체결 */
export default function Sign() {
  const [a, setA] = useState<Agreement>(DEFAULT_AGREEMENT);
  const [path, setPath] = useState("");
  const size = useRef({ w: PAD_W, h: PAD_H });
  const [padSize, setPadSize] = useState({ w: PAD_W, h: PAD_H });
  const pathRef = useRef("");

  useEffect(() => {
    getAgreement().then(setA);
  }, []);

  const toPad = (x: number, y: number) =>
    `${Math.round((x / size.current.w) * PAD_W)} ${Math.round((y / size.current.h) * PAD_H)}`;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // 서명하는 동안 바깥 스크롤이 손가락을 가져가지 못하게
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        pathRef.current += ` M${toPad(e.nativeEvent.locationX, e.nativeEvent.locationY)}`;
        setPath(pathRef.current);
      },
      onPanResponderMove: (e) => {
        pathRef.current += ` L${toPad(e.nativeEvent.locationX, e.nativeEvent.locationY)}`;
        setPath(pathRef.current);
      },
    }),
  ).current;

  const clear = () => {
    pathRef.current = "";
    setPath("");
  };

  const onSign = async () => {
    // 재교섭이어도 처음 체결한 날은 유지 (무분규 일수 기준)
    const signed: Agreement = { ...a, signature: path.trim(), signedAt: a.signedAt ?? Date.now() };
    await saveAgreement(signed);
    await setOnboarded(true);
    startWatcher(await getCravingApps(), signed);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // 온보딩이든 설정의 재교섭이든, 쌓인 화면을 모두 닫고 사무실 탭으로
    if (router.canDismiss()) router.dismissAll();
    router.replace("/home");
  };

  return (
    <Screen
      step="4 / 4"
      scroll
      footer={
        <>
          <PrimaryButton title={path ? "서명하고 협약 체결" : "아래 칸에 서명해 주세요"} onPress={onSign} disabled={!path} />
          {path ? <PrimaryButton title="서명 다시 하기" variant="ghost" onPress={clear} /> : null}
        </>
      }
    >
      <Title>협약서에 서명해 주십시오</Title>
      <AgreementDoc a={a} />
      <Text style={styles.label}>대표이사 서명</Text>
      <View
        style={styles.pad}
        onLayout={(e) => {
          size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
          setPadSize(size.current);
        }}
        {...pan.panHandlers}
      >
        {/* 퍼센트 크기는 이 안에서 0이 될 수 있어서, 잰 크기를 숫자로 넣는다 */}
        <Svg
          width={padSize.w}
          height={padSize.h}
          style={StyleSheet.absoluteFill}
          viewBox={`0 0 ${PAD_W} ${PAD_H}`}
          preserveAspectRatio="none"
          pointerEvents="none"
        >
          <Path d={path} stroke={colors.text} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        {!path ? <Text style={styles.placeholder}>여기에 손가락으로 서명</Text> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.sub, fontWeight: "700" },
  pad: {
    height: 150,
    borderRadius: 10,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.brand,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholder: { position: "absolute", color: colors.sub },
});
