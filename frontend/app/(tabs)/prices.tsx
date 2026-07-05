import { View, Text, StyleSheet, ScrollView, Pressable, TextInput } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, radius, font, shadow, images } from "@/src/theme";
import { api } from "@/src/api";

const CATEGORIES = [
  { key: "local", label: "Local Market" },
  { key: "apmc", label: "National APMC" },
  { key: "export", label: "Export" },
];

const CROP_ICON: Record<string, { icon: string; bg: string; color: string }> = {
  "Rice (Sona Masuri)": { icon: "🌾", bg: "#DCFCE7", color: "#166534" },
  "Lemon": { icon: "🍋", bg: "#FEF3C7", color: "#B45309" },
  "Groundnut": { icon: "🥜", bg: "#DBEAFE", color: "#1E40AF" },
  "Cotton": { icon: "🌿", bg: "#F3F4F6", color: "#374151" },
  "Chilli": { icon: "🌶️", bg: "#FEE2E2", color: "#991B1B" },
  "Turmeric": { icon: "🌱", bg: "#FEF3C7", color: "#B45309" },
  "Maize": { icon: "🌽", bg: "#FEF3C7", color: "#92400E" },
  "Tomato": { icon: "🍅", bg: "#FEE2E2", color: "#991B1B" },
};

export default function Prices() {
  const [data, setData] = useState<any>(null);
  const [cat, setCat] = useState("local");
  const [query, setQuery] = useState("");

  useEffect(() => { api.prices(cat).then(setData).catch(() => {}); }, [cat]);

  const filtered = (data?.prices || []).filter((p: any) =>
    !query || p.crop.toLowerCase().includes(query.toLowerCase()) || p.market.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <View style={styles.headerRow}>
        <Image source={{ uri: images.farmerAvatar }} style={styles.avatar} />
        <Text style={styles.brand}>Kisan AI</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Search */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            testID="price-search"
            placeholder="Search markets or crops..."
            placeholderTextColor={colors.muted}
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
          />
        </View>

        {/* Categories */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          {CATEGORIES.map((c) => {
            const on = cat === c.key;
            return (
              <Pressable
                key={c.key}
                testID={`cat-${c.key}`}
                onPress={() => setCat(c.key)}
                style={[styles.catChip, on ? styles.catChipOn : styles.catChipOff]}
              >
                <Text style={[styles.catText, { color: on ? "#fff" : colors.onSurface }]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Smart analysis */}
        <LinearGradient
          colors={[colors.brand, colors.brandDark]}
          style={styles.smartCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.smartLabel}>SMART ANALYSIS</Text>
          <Text style={styles.smartTitle}>Market Prediction: <Text style={{ color: colors.brandSecondary }}>{data?.prediction?.action || "Sell Now"}</Text></Text>
          <Text style={styles.smartBody}>{data?.prediction?.reason}</Text>
          <Pressable style={styles.smartCta} testID="full-analysis-btn">
            <Text style={styles.smartCtaText}>View Full Analysis  →</Text>
          </Pressable>
        </LinearGradient>

        <View style={styles.liveRow}>
          <Text style={styles.liveTitle}>Live Market Rates</Text>
          <Text style={styles.liveSub}>Updated {data?.updated_min_ago ?? 2} mins ago</Text>
        </View>

        {filtered.map((p: any) => {
          const meta = CROP_ICON[p.crop] || { icon: "🌱", bg: "#E5E7EB", color: "#374151" };
          const up = p.change_pct >= 0;
          return (
            <View key={p.crop} style={styles.priceCard} testID={`price-${p.crop}`}>
              <View style={[styles.cropIcon, { backgroundColor: meta.bg }]}>
                <Text style={{ fontSize: 22 }}>{meta.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cropName}>{p.crop}</Text>
                <Text style={styles.cropMarket}>{p.market}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.cropPrice}>₹{p.price.toLocaleString()} <Text style={styles.cropUnit}>/{p.unit}</Text></Text>
                <View style={styles.trend}>
                  <Ionicons name={up ? "trending-up" : "trending-down"} size={14} color={up ? colors.success : colors.error} />
                  <Text style={{ color: up ? colors.success : colors.error, fontWeight: "700", marginLeft: 3 }}>{Math.abs(p.change_pct)}% Today</Text>
                </View>
              </View>
            </View>
          );
        })}

        <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.md }}>
          <View style={[styles.tipCard, { backgroundColor: "#FEF3C7", flex: 1 }]}>
            <MaterialCommunityIcons name="lightbulb-on-outline" size={22} color="#B45309" />
            <Text style={[styles.tipTitle, { color: "#B45309" }]}>Pro Tip</Text>
            <Text style={styles.tipBody}>{data?.pro_tip || "Watch groundnut prices in Anantapur."}</Text>
          </View>
          <View style={[styles.tipCard, { backgroundColor: colors.brandTertiary, flex: 1 }]}>
            <Ionicons name="notifications" size={22} color={colors.brand} />
            <Text style={[styles.tipTitle, { color: colors.brand }]}>Alerts</Text>
            <Text style={styles.tipBody}>{data?.alert || "Cotton price alert set."}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  headerRow: { flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: spacing.md },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  brand: { fontSize: font.xl, fontWeight: "800", color: colors.brand },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: 120 },
  searchBar: {
    flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff",
    borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: font.md, color: colors.onSurface },
  catRow: { gap: spacing.sm, paddingVertical: spacing.md },
  catChip: { paddingHorizontal: spacing.lg, paddingVertical: 10, borderRadius: radius.pill, flexShrink: 0 },
  catChipOn: { backgroundColor: colors.brand },
  catChipOff: { backgroundColor: "#E5E7EB" },
  catText: { fontWeight: "700", fontSize: font.md },

  smartCard: { borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md },
  smartLabel: { color: "#A7F3D0", fontSize: font.sm, fontWeight: "800", letterSpacing: 1, marginBottom: spacing.xs },
  smartTitle: { color: "#fff", fontSize: font.xl, fontWeight: "800", marginBottom: spacing.sm },
  smartBody: { color: "#D1FAE5", fontSize: font.md, lineHeight: 20, marginBottom: spacing.md },
  smartCta: { backgroundColor: colors.brandSecondary, alignSelf: "flex-start", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md },
  smartCtaText: { color: colors.onBrandSecondary, fontWeight: "800", fontSize: font.md },

  liveRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.md, marginBottom: spacing.sm },
  liveTitle: { fontSize: font.lg, fontWeight: "800", color: colors.brand },
  liveSub: { fontSize: font.base, color: colors.muted },

  priceCard: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#fff",
    padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.sm, gap: spacing.md,
    ...shadow.card,
  },
  cropIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  cropName: { fontSize: font.md, fontWeight: "700", color: colors.onSurface },
  cropMarket: { fontSize: font.base, color: colors.muted, marginTop: 2 },
  cropPrice: { fontSize: font.lg, fontWeight: "800", color: colors.onSurface },
  cropUnit: { fontSize: font.sm, color: colors.muted, fontWeight: "500" },
  trend: { flexDirection: "row", alignItems: "center", marginTop: 2 },

  tipCard: { borderRadius: radius.lg, padding: spacing.md },
  tipTitle: { fontSize: font.md, fontWeight: "800", marginTop: spacing.xs },
  tipBody: { fontSize: font.base, color: colors.onSurface, marginTop: spacing.xs, lineHeight: 18 },
});
