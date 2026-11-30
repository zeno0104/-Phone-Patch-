import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState, StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { ThumbArt } from "@/components/Thumb";
import { Card, Title } from "@/components/ui";
import {
  canDrawOverlays,
  hasNotificationPermission,
  hasUsagePermission,
  openOverlaySettings,
  openUsageSettings,
  requestNotificationPermission,
} from "@/lib/usage";
import { colors } from "@/theme/colors";

/** ② 노조 사무실 설치 허가: 사용 정보 접근(필수) + 다른 앱 위에 표시(요구서 전달용) */
export default function Permission() {
  const [usage, setUsage] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [notif, setNotif] = useState(true);

  const check = useCallback(async () => {
    setUsage(await hasUsagePermission());
    setOverlay(canDrawOverlays());
    setNotif(await hasNotificationPermission());
  }, []);

  useEffect(() => {
    check();
    // 설정 화면에서 돌아오는 순간(active) 다시 확인
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") check();
    });
    return () => sub.remove();
  }, [check]);

  const footer = !usage ? (
    <PrimaryButton title="근로시간 열람 허가하기" onPress={openUsageSettings} />
  ) : !overlay ? (
    <>
      <PrimaryButton title="요구서 전달 허가하기" onPress={openOverlaySettings} />
      <PrimaryButton title="나중에 할게요" variant="ghost" onPress={() => router.push("/pick-apps")} />
    </>
  ) : (
    <PrimaryButton title="다음" onPress={() => router.push("/pick-apps")} />
  );

  return (
    <Screen step="1 / 4" scroll footer={footer}>
      <Title>노조 사무실 설치를{"\n"}허가해 주십시오</Title>

      <Card style={usage && styles.done}>
        <Item title="근로시간 열람 (사용 정보 접근)" ok={usage}>
          엄지가 어느 앱에서 몇 분 일했는지만 봅니다. 화면 내용이나 메시지는 보지 않습니다.
        </Item>
      </Card>

      <Card style={overlay && styles.done}>
        <Item title="요구서 전달 (다른 앱 위에 표시)" ok={overlay}>
          협약을 어겼을 때 요구서와 시위를 전달하는 데 씁니다. 폰 사용을 막지는 않습니다.
        </Item>
      </Card>

      <Card style={notif && styles.done}>
        <Item title="노조 소식 알림 (선택)" ok={notif}>
          요구서 전달이 꺼져 있을 때 알림으로 대신 보내고, 노조 사무실이 열려 있다는 표시를 보여줘요.
        </Item>
        {!notif ? (
          <PrimaryButton title="알림 허락하기" variant="ghost" onPress={async () => setNotif(await requestNotificationPermission())} />
        ) : null}
      </Card>

      <Text style={styles.hint}>설정 목록에서 '엄지노동조합'을 찾아 켜 주세요. 돌아오면 자동으로 확인해요.</Text>
    </Screen>
  );
}

function Item({ title, ok, children }: { title: string; ok: boolean; children: string }) {
  return (
    <View style={styles.row}>
      <ThumbArt mood={ok ? "cry" : "calm"} band={ok ? "허가" : "대기"} size={46} />
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>
          {title} {ok ? <Text style={styles.ok}>· 허가됨</Text> : null}
        </Text>
        <Text style={styles.rowBody}>{children}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  done: { borderColor: colors.ok, backgroundColor: colors.okBg },
  row: { flexDirection: "row", gap: 12, alignItems: "center" },
  rowText: { flex: 1, gap: 4 },
  rowTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  rowBody: { color: colors.sub, lineHeight: 20 },
  ok: { color: colors.ok },
  hint: { color: colors.sub, textAlign: "center", fontSize: 13, lineHeight: 19 },
});
