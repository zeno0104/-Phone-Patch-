import {
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";

export default function App() {
  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <View>
          <Text style={styles.title}>폰 패치</Text>
          <Text style={styles.subTitle}>폰과 싸우지 않고, 같이 살기</Text>
        </View>
        <View style={styles.contents}>
          <Text style={styles.contentsText}>폰을 뺏지 않아요.</Text>
          <Text style={styles.contentsText}>
            평소엔 조용히 있다가, 잠과 멈춤의
          </Text>
          <Text style={styles.contentsText}>선을 넘을 때만 곁에 있을게요.</Text>
        </View>
      </View>
      <Pressable
        style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
        onPress={() => console.log("시작하기")}
      >
        <Text style={styles.btnText}>시작하기</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1F2A27",
    paddingHorizontal: 30,
    paddingBottom: 40, // 바닥(제스처 바)에 딱 붙지 않게
  },
  top: {
    flex: 1, // 버튼을 뺀 나머지 공간 전부
    justifyContent: "center",
    gap: 30,
  },
  title: {
    color: "white",
    fontSize: 30,
    fontWeight: "700",
  },
  subTitle: {
    color: "#9AABA5", // 어두운 배경에서 보이는 밝은 회색
    marginTop: 4,
  },
  contents: {
    borderWidth: 1,
    borderColor: "#2C3935", // 테두리 색을 꼭 같이
    padding: 14,
    borderRadius: 10,
    backgroundColor: "#1B2320",
    gap: 2,
  },
  contentsText: {
    color: "white",
    lineHeight: 22,
  },
  btn: {
    height: 52,
    borderRadius: 10,
    backgroundColor: "#5EBFA8",
    justifyContent: "center",
    alignItems: "center",
  },
  btnPressed: {
    opacity: 0.7, // 눌렀을 때 살짝 흐려짐
  },
  btnText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#12201C",
  },
});
