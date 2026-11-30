import { BlackHanSans_400Regular, useFonts } from "@expo-google-fonts/black-han-sans";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { colors } from "@/theme/colors";

/**
 * 앱 전체 틀. Stack = 화면을 카드처럼 쌓는 방식이라 뒤로 가기가 된다.
 * 각 화면이 자기 제목을 그리므로 기본 헤더는 숨긴다.
 * 현수막 글꼴(Black Han Sans)을 다 불러온 뒤에 화면을 그린다.
 */
export default function RootLayout() {
  const [loaded] = useFonts({ BlackHanSans_400Regular });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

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
