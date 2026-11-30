import * as Sharing from "expo-sharing";
import { type ComponentRef, type ReactNode, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { captureRef } from "react-native-view-shot";
import { colors } from "@/theme/colors";

/**
 * 감싼 내용을 이미지로 찍어서 공유한다 (성명서, 명세서, 소식지).
 * 공유 버튼은 사진에 안 찍히게 바깥에 둔다.
 */
export function ShareCard({ children, label = "이미지로 공유", style }: { children: ReactNode; label?: string; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);

  const share = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await captureRef(ref, { format: "png", quality: 1 });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "전국엄지노동조합" });
    } catch {
      // 공유를 취소하거나 실패해도 조용히
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={style}>
      <View ref={ref} collapsable={false} style={styles.capture}>
        {children}
      </View>
      <Pressable onPress={share} style={styles.btn} accessibilityRole="button" hitSlop={8}>
        <Text style={styles.btnText}>{busy ? "준비 중…" : label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  capture: { backgroundColor: colors.bg },
  btn: { alignSelf: "flex-end", marginTop: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: colors.line },
  btnText: { color: colors.sub, fontWeight: "700", fontSize: 13 },
});
