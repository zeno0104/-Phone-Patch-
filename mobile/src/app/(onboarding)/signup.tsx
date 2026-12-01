import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Thumb } from "@/components/Thumb";
import { Card, Quote, Title } from "@/components/ui";
import { ApiError, login, signup } from "@/lib/api";
import { profileNow, saveProfile } from "@/lib/profile";
import { colors } from "@/theme/colors";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 사장 등록: 회원가입 / 로그인. 온보딩에서는 '가입 없이 시작'도 된다 */
export default function Signup() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromSettings = from === "settings";
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState(profileNow().bossName);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const next = () => {
    if (fromSettings) router.back();
    else router.push("/permission");
  };

  const submit = async () => {
    setErr("");
    if (mode === "signup" && !name.trim()) return setErr("사장님 이름을 적어 주세요.");
    if (!EMAIL.test(email.trim())) return setErr("이메일 형식을 확인해 주세요.");
    if (pw.length < 8) return setErr("비밀번호는 8자 이상이에요.");
    setBusy(true);
    try {
      const r = mode === "signup" ? await signup(email.trim(), pw, name.trim()) : await login(email.trim(), pw);
      await saveProfile({ bossName: r.user.bossName, email: r.user.email, token: r.token });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      next();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "알 수 없는 오류가 났어요.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  const skip = async () => {
    if (!name.trim()) return setErr("가입 없이 시작해도 사장님 이름은 필요해요.");
    await saveProfile({ bossName: name.trim() });
    next();
  };

  const who = name.trim() ? `${name.trim()} 사장님` : "사장님";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="height">
      <Screen
        step={fromSettings ? undefined : "사장 등록"}
        scroll
        footer={
          <>
            <PrimaryButton title={busy ? "노조 본부에 접수 중…" : mode === "signup" ? "가입하고 계속" : "로그인하고 계속"} onPress={submit} disabled={busy} />
            {!fromSettings ? <PrimaryButton title="가입 없이 시작하기" variant="ghost" onPress={skip} /> : null}
          </>
        }
      >
        <Title>{mode === "signup" ? "사장 등록" : "다시 오셨군요"}</Title>
        <View style={styles.hero}>
          <Thumb mood="sly" band={null} tie size={80} />
          <Quote who="노조 서기 엄지">
            {mode === "signup"
              ? `${who}, 교섭 상대의 이름은 알아야죠. 협약서와 요구서에 이 이름이 들어갑니다.`
              : "가입했던 이메일로 로그인하면 사장님 이름을 그대로 불러올게요."}
          </Quote>
        </View>

        <View style={styles.tabs}>
          {(["signup", "login"] as const).map((m) => (
            <Pressable key={m} onPress={() => { setMode(m); setErr(""); }} style={[styles.tab, mode === m && styles.tabOn]} accessibilityRole="tab">
              <Text style={[styles.tabText, mode === m && styles.tabTextOn]}>{m === "signup" ? "회원가입" : "로그인"}</Text>
            </Pressable>
          ))}
        </View>

        <Card>
          {mode === "signup" ? (
            <>
              <Text style={styles.label}>사장님 이름 (앱에서 부르는 이름)</Text>
              <TextInput value={name} onChangeText={setName} placeholder="예: 김철수" placeholderTextColor={colors.sub} style={styles.input} maxLength={12} />
            </>
          ) : null}
          <Text style={styles.label}>이메일</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="boss@example.com"
            placeholderTextColor={colors.sub}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Text style={styles.label}>비밀번호 (8자 이상)</Text>
          <TextInput
            value={pw}
            onChangeText={setPw}
            placeholder="••••••••"
            placeholderTextColor={colors.sub}
            style={styles.input}
            secureTextEntry
            autoCapitalize="none"
            onSubmitEditing={submit}
          />
          {busy ? <ActivityIndicator color={colors.brand} /> : null}
          {err ? <Text style={styles.err}>{err}</Text> : null}
        </Card>
        <Text style={styles.small}>
          가입하면 사장님 이름이 노조 본부(서버)에 저장돼요. 사용 기록은 서버로 보내지 않아요.
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", gap: 4 },
  tabs: { flexDirection: "row", backgroundColor: colors.paper, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: colors.line },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: "center" },
  tabOn: { backgroundColor: colors.brand },
  tabText: { color: colors.sub, fontWeight: "800", fontSize: 15 },
  tabTextOn: { color: "#fff" },
  label: { color: colors.sub, fontSize: 13, fontWeight: "700", marginTop: 4 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, height: 48, color: colors.text, fontSize: 16 },
  err: { color: colors.brand, fontWeight: "800", lineHeight: 20 },
  small: { color: colors.sub, fontSize: 12, lineHeight: 18, textAlign: "center" },
});
