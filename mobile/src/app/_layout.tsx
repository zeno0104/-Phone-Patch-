import { BlackHanSans_400Regular, useFonts } from "@expo-google-fonts/black-han-sans";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { loadProfile } from "@/lib/profile";
import { setWatcherLook } from "@/lib/usage";
import { getWelfare } from "@/lib/welfare";
import { colors } from "@/theme/colors";

/**
 * 앱 전체 틀. Stack = 화면을 카드처럼 쌓는 방식이라 뒤로 가기가 된다.
 * 각 화면이 자기 제목을 그리므로 기본 헤더는 숨긴다.
 * 현수막 글꼴(Black Han Sans)과 사장 프로필을 다 불러온 뒤에 화면을 그린다.
 * 메인 화면들은 (tabs) 안에 있고 아래 탭 메뉴로 오간다.
 */
export default function RootLayout() {
  const [loaded] = useFonts({ BlackHanSans_400Regular });
  const [ready, setReady] = useState(false);

  // 사장님 이름(화면 문구에 바로 씀)과 엄지 옷(오버레이에 넘김)을 먼저 읽어 둔다
  useEffect(() => {
    Promise.all([loadProfile(), getWelfare().then((w) => setWatcherLook(w.equipped))])
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  if (!loaded || !ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: "slide_from_right",
        }}
      />
    </>
  );
}
