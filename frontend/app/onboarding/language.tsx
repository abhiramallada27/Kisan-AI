import { View, Text, StyleSheet, Pressable, SafeAreaView } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { store } from "@/src/api";
import { colors, spacing, radius, font, shadow } from "@/src/theme";

const LANGS = [
  { code: "te", label: "తెలుగు", en: "Telugu", flag: "🌾" },
  { code: "hi", label: "हिन्दी", en: "Hindi", flag: "🌱" },
  { code: "en", label: "English", en: "English", flag: "🌿" },
];

export default function LanguageScreen() {
  const router = useRouter();
  const pick = async (code: string) => {
    await store.setLanguage(code);
    router.push("/onboarding/pin");
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.logo}>🌱  Kisan AI</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>Choose your language</Text>
        <Text style={styles.subtitle}>మీ భాష ఎంచుకోండి • अपनी भाषा चुनें</Text>

        {LANGS.map((l) => (
          <Pressable
            key={l.code}
            testID={`lang-${l.code}`}
            style={({ pressed }) => [styles.langCard, pressed && { opacity: 0.85 }]}
            onPress={() => pick(l.code)}
          >
            <Text style={styles.flag}>{l.flag}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.langText}>{l.label}</Text>
              <Text style={styles.langSub}>{l.en}</Text>
            </View>
            <Ionicons name="chevron-forward" size={26} color={colors.brand} />
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
  logo: { fontSize: font.xxl, fontWeight: "800", color: colors.brand },
  content: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xxl },
  title: { fontSize: font.xxxl, fontWeight: "800", color: colors.onSurface },
  subtitle: { fontSize: font.lg, color: colors.muted, marginTop: spacing.sm, marginBottom: spacing.xxl },
  langCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.xl,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  flag: { fontSize: 36, marginRight: spacing.lg },
  langText: { fontSize: font.xxl, fontWeight: "700", color: colors.onSurface },
  langSub: { fontSize: font.base, color: colors.muted, marginTop: 2 },
});
