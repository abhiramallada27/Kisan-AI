import { View, Text, StyleSheet, Pressable, SafeAreaView, TextInput } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, font, shadow } from "@/src/theme";

export default function PinScreen() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [err, setErr] = useState("");

  const next = () => {
    if (step === 1) {
      if (pin.length !== 4) return setErr("Enter 4 digits");
      setErr("");
      setStep(2);
    } else {
      if (confirm !== pin) return setErr("PINs don't match");
      router.push({ pathname: "/onboarding/profile", params: { pin } });
    }
  };

  const active = step === 1 ? pin : confirm;
  const setActive = step === 1 ? setPin : setConfirm;

  return (
    <SafeAreaView style={styles.root}>
      <Pressable onPress={() => router.back()} style={styles.back} testID="back-btn">
        <Ionicons name="arrow-back" size={26} color={colors.brand} />
      </Pressable>

      <View style={styles.content}>
        <Text style={styles.emoji}>🔐</Text>
        <Text style={styles.title}>{step === 1 ? "Set your 4-digit PIN" : "Confirm your PIN"}</Text>
        <Text style={styles.subtitle}>
          {step === 1
            ? "Remember this — you'll use it to open the app"
            : "Enter the same 4 digits again"}
        </Text>

        <View style={styles.pinRow}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.pinBox, active.length > i && styles.pinBoxFilled]}>
              <Text style={styles.pinDigit}>{active[i] ? "•" : ""}</Text>
            </View>
          ))}
        </View>

        {!!err && <Text style={styles.err}>{err}</Text>}

        <TextInput
          testID="pin-input"
          value={active}
          onChangeText={(v) => setActive(v.replace(/\D/g, "").slice(0, 4))}
          keyboardType="number-pad"
          style={styles.hiddenInput}
          autoFocus
        />

        <View style={styles.keypad}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, "clear", 0, "next"].map((k, idx) => (
            <Pressable
              key={idx}
              testID={`key-${k}`}
              style={({ pressed }) => [
                styles.key,
                k === "next" && { backgroundColor: colors.brandPrimary },
                pressed && { opacity: 0.8 },
              ]}
              onPress={() => {
                if (k === "clear") setActive(active.slice(0, -1));
                else if (k === "next") next();
                else if (active.length < 4) setActive(active + String(k));
              }}
            >
              {k === "clear" ? (
                <Ionicons name="backspace-outline" size={26} color={colors.brand} />
              ) : k === "next" ? (
                <Ionicons name="arrow-forward" size={26} color="#fff" />
              ) : (
                <Text style={styles.keyText}>{k}</Text>
              )}
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  back: { padding: spacing.lg },
  content: { flex: 1, paddingHorizontal: spacing.xl, alignItems: "center" },
  emoji: { fontSize: 56, marginTop: spacing.lg },
  title: { fontSize: font.xxl, fontWeight: "800", color: colors.onSurface, marginTop: spacing.lg, textAlign: "center" },
  subtitle: { fontSize: font.lg, color: colors.muted, marginTop: spacing.sm, textAlign: "center" },
  pinRow: { flexDirection: "row", marginTop: spacing.xxl, gap: spacing.md },
  pinBox: {
    width: 56, height: 68, borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary, borderWidth: 2, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  pinBoxFilled: { borderColor: colors.brand, backgroundColor: colors.brandTertiary },
  pinDigit: { fontSize: 32, color: colors.brand, fontWeight: "800" },
  err: { color: colors.error, marginTop: spacing.md, fontSize: font.md },
  hiddenInput: { position: "absolute", opacity: 0, height: 0, width: 0 },
  keypad: {
    flexDirection: "row", flexWrap: "wrap", justifyContent: "center",
    marginTop: spacing.xxl, gap: spacing.md, width: "100%", maxWidth: 320,
  },
  key: {
    width: 88, height: 68, borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: colors.border, ...shadow.card,
  },
  keyText: { fontSize: 28, fontWeight: "700", color: colors.onSurface },
});
