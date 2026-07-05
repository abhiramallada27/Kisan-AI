import { View, Text, StyleSheet, Pressable, SafeAreaView, TextInput, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, font, shadow } from "@/src/theme";
import { api, store } from "@/src/api";

export default function ProfileScreen() {
  const router = useRouter();
  const { pin } = useLocalSearchParams<{ pin: string }>();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("Vijayawada, AP");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    if (!name.trim()) return setErr("Enter your name");
    setBusy(true);
    setErr("");
    try {
      const lang = await store.getLanguage();
      const user = await api.register({
        name: name.trim(),
        phone: phone.trim() || null,
        pin: String(pin),
        language: lang,
        location,
      });
      await store.setUser(user);
      await store.setOnboarded();
      router.replace("/(tabs)/home");
    } catch (e: any) {
      setErr(e.message || "Failed to register");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <Pressable onPress={() => router.back()} style={styles.back} testID="back-btn">
          <Ionicons name="arrow-back" size={26} color={colors.brand} />
        </Pressable>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.emoji}>👨‍🌾</Text>
          <Text style={styles.title}>Tell us about yourself</Text>
          <Text style={styles.subtitle}>మీ గురించి కొంచెం చెప్పండి</Text>

          <Text style={styles.label}>Your Name *</Text>
          <TextInput testID="name-input" value={name} onChangeText={setName} style={styles.input} placeholder="Ramesh" placeholderTextColor={colors.muted} />

          <Text style={styles.label}>Phone (optional)</Text>
          <TextInput testID="phone-input" value={phone} onChangeText={setPhone} style={styles.input} keyboardType="phone-pad" placeholder="9876543210" placeholderTextColor={colors.muted} />

          <Text style={styles.label}>Location</Text>
          <TextInput testID="loc-input" value={location} onChangeText={setLocation} style={styles.input} placeholder="Village, District" placeholderTextColor={colors.muted} />

          {!!err && <Text style={styles.err}>{err}</Text>}

          <Pressable testID="continue-btn" style={styles.btn} onPress={submit} disabled={busy}>
            <Text style={styles.btnText}>{busy ? "Setting up…" : "Continue"}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  back: { padding: spacing.lg },
  content: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl, alignItems: "stretch" },
  emoji: { fontSize: 56, textAlign: "center" },
  title: { fontSize: font.xxl, fontWeight: "800", color: colors.onSurface, textAlign: "center", marginTop: spacing.md },
  subtitle: { fontSize: font.md, color: colors.muted, textAlign: "center", marginTop: spacing.xs, marginBottom: spacing.xl },
  label: { fontSize: font.md, color: colors.onSurface, fontWeight: "600", marginTop: spacing.lg, marginBottom: spacing.sm },
  input: {
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, padding: spacing.lg, fontSize: font.lg, color: colors.onSurface, ...shadow.card,
  },
  err: { color: colors.error, marginTop: spacing.md, textAlign: "center", fontSize: font.md },
  btn: {
    marginTop: spacing.xxl, backgroundColor: colors.brandPrimary, padding: spacing.lg,
    borderRadius: radius.pill, alignItems: "center", ...shadow.strong,
  },
  btnText: { color: "#fff", fontSize: font.lg, fontWeight: "800" },
});
