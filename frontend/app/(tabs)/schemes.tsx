import { View, Text, StyleSheet, ScrollView, Pressable, Linking } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, radius, font, shadow } from "@/src/theme";
import { api, store } from "@/src/api";

const CAT_COLORS: Record<string, { bg: string; fg: string }> = {
  "Direct Cash": { bg: "#DCFCE7", fg: "#166534" },
  "Insurance": { bg: "#DBEAFE", fg: "#1E40AF" },
  "Credit": { bg: "#FEF3C7", fg: "#B45309" },
  "Advisory": { bg: "#F3E8FF", fg: "#6D28D9" },
};

export default function Schemes() {
  const [schemes, setSchemes] = useState<any[]>([]);
  const [lang, setLang] = useState("te");

  useEffect(() => {
    api.schemes().then((r) => setSchemes(r.schemes)).catch(() => {});
    store.getLanguage().then(setLang);
  }, []);

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Government Schemes</Text>
          <Text style={styles.subtitle}>Financial support & benefits for farmers</Text>
        </View>
        <MaterialCommunityIcons name="hand-coin-outline" size={30} color={colors.brand} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {schemes.map((s) => {
          const cat = CAT_COLORS[s.category] || { bg: "#E5E7EB", fg: "#374151" };
          const title = lang === "te" ? s.title_te : s.title;
          const elig = lang === "te" ? s.eligibility_te : s.eligibility;
          return (
            <Pressable key={s.id} style={styles.card} testID={`scheme-${s.id}`} onPress={() => Linking.openURL(s.link)}>
              <View style={styles.cardTop}>
                <View style={[styles.catPill, { backgroundColor: cat.bg }]}>
                  <Text style={[styles.catText, { color: cat.fg }]}>{s.category}</Text>
                </View>
                <Text style={styles.amount}>{s.amount}</Text>
              </View>
              <Text style={styles.cardTitle}>{title}</Text>
              <Text style={styles.cardBody}>{elig}</Text>
              <View style={styles.cardFoot}>
                <Text style={styles.applyText}>Learn more & Apply</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.brand} />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.lg },
  title: { fontSize: font.xxxl, fontWeight: "800", color: colors.onSurface },
  subtitle: { fontSize: font.md, color: colors.muted, marginTop: spacing.xs },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: 120 },
  card: { backgroundColor: "#fff", borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadow.card },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catPill: { paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.pill },
  catText: { fontSize: font.sm, fontWeight: "800" },
  amount: { fontSize: font.md, fontWeight: "800", color: colors.brand },
  cardTitle: { fontSize: font.xl, fontWeight: "800", color: colors.onSurface, marginTop: spacing.md },
  cardBody: { fontSize: font.md, color: colors.muted, marginTop: spacing.xs, lineHeight: 20 },
  cardFoot: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 4, marginTop: spacing.md },
  applyText: { color: colors.brand, fontWeight: "800", fontSize: font.md },
});
