import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";

const STEPS = [
  { label: "진단", desc: "나는 어떤 갈망형일까" },
  { label: "껌", desc: "앱을 여는 순간의 한 알" },
  { label: "패치", desc: "조금씩 줄여가기" },
  { label: "당근", desc: "되찾은 시간 보기" },
] as const;

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>폰 패치</Text>
      <Text style={styles.subtitle}>막지 않는 디톡스</Text>
      <View style={styles.steps}>
        {STEPS.map((step) => (
          <View key={step.label} style={styles.step}>
            <Text style={styles.stepLabel}>{step.label}</Text>
            <Text style={styles.stepDesc}>{step.desc}</Text>
          </View>
        ))}
      </View>
      <StatusBar style="dark" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: { fontSize: 32, fontWeight: "700", color: "#1d2430" },
  subtitle: { fontSize: 16, color: "#5b6575", marginTop: 4, marginBottom: 32 },
  steps: { width: "100%", gap: 12 },
  step: {
    backgroundColor: "#e6f2ef",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  stepLabel: { fontSize: 16, fontWeight: "700", color: "#2f7d6d" },
  stepDesc: { fontSize: 14, color: "#5b6575", marginTop: 2 },
});
