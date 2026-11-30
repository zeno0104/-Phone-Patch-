import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { isOnboarded } from "@/lib/storage";
import { colors } from "@/theme/colors";

/**
 * 주소 "/" = 앱을 켜면 제일 먼저 오는 곳.
 * 화면은 없고, 온보딩을 마쳤는지 보고 갈 곳을 정한다.
 */
export default function Index() {
  const [done, setDone] = useState<boolean | null>(null);

  useEffect(() => {
    isOnboarded().then(setDone);
  }, []);

  // 저장된 값을 읽는 동안은 빈 배경만 보여준다 (아주 짧음)
  if (done === null) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return <Redirect href={done ? "/home" : "/welcome"} />;
}
