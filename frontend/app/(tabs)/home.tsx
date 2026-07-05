import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from "react-native";
import { Image } from "expo-image";
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, radius, font, shadow, images } from "@/src/theme";
import { api, store, t as trans } from "@/src/api";

const SYMPTOMS = [
  { key: "yellow", label: "Yellow Leaves", color: "#FEF3C7", dot: "#F59E0B" },
  { key: "spots", label: "Spots on Leaves", color: "#F3F4F6", dot: "#374151" },
  { key: "holes", label: "Holes in Leaves", color: "#FED7AA", dot: "#DC2626" },
  { key: "wilt", label: "Wilting", color: "#FECDD3", dot: "#BE123C" },
  { key: "healthy", label: "Looks Healthy", color: "#D1FAE5", dot: "#059669" },
];

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [weather, setWeather] = useState<any>(null);
  const [prices, setPrices] = useState<any>(null);
  const [lands, setLands] = useState<any[]>([]);
  const [lang, setLang] = useState("te");
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const u = await store.getUser();
    const l = await store.getLanguage();
    setUser(u); setLang(l);
    try {
      const [w, p, lds] = await Promise.all([
        api.weather().catch(() => null),
        api.prices().catch(() => null),
        u ? api.lands(u.id).catch(() => []) : Promise.resolve([]),
      ]);
      setWeather(w); setPrices(p); setLands(lds || []);
    } catch (e) {}
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const T = trans[lang] || trans.en;
  const alertItems = [];
  if (weather?.alert) alertItems.push({ icon: "cloud-heavy-rain", text: weather.alert.title });
  if (prices?.prices?.[0]) {
    const p = prices.prices[0];
    alertItems.push({ icon: "trending-up", text: `${p.crop.split(" ")[0]} Price ${p.change_pct > 0 ? "Increased" : "Changed"} ${Math.abs(p.change_pct)}%` });
  }
  if (alertItems.length === 0) alertItems.push({ icon: "info", text: "Heavy Rain Tomorrow" }, { icon: "trending-up", text: "Rice Price Increased 5%" });

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.leaf}>🌱</Text>
          <Text style={styles.brand}>Kisan AI</Text>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.welcome} numberOfLines={1}>Welcome, {user?.name || "Farmer"}</Text>
          <Pressable onPress={() => router.push("/lands")} testID="avatar-btn">
            <Image source={{ uri: images.farmerAvatar }} style={styles.avatar} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
      >
        {/* Alerts */}
        <View style={styles.alertCard} testID="alerts-card">
          <View style={styles.alertHeader}>
            <Ionicons name="notifications" size={18} color={colors.warning} />
            <Text style={styles.alertTitle}>Important Alerts</Text>
          </View>
          {alertItems.map((a, i) => (
            <Pressable key={i} style={styles.alertRow}>
              <Text style={styles.alertText}>{a.text}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>

        {/* Weather + Prices */}
        <View style={styles.twoCol}>
          <Pressable style={[styles.miniCard, { backgroundColor: colors.infoBg, flex: 1 }]} onPress={() => router.push("/(tabs)/weather")} testID="weather-mini">
            <View style={styles.miniRow}>
              <Ionicons name="cloud-outline" size={18} color={colors.info} />
              <Text style={[styles.miniLabel, { color: colors.info }]}>Weather</Text>
            </View>
            <Text style={styles.bigTemp}>{weather?.current?.temp != null ? `${Math.round(weather.current.temp)}°C` : "--"}</Text>
            <Text style={[styles.miniSub, { color: colors.info }]}>Rain {weather?.current?.rain_prob ?? 70}%</Text>
          </Pressable>

          <Pressable style={[styles.miniCard, { backgroundColor: "#FEF3C7", flex: 1 }]} onPress={() => router.push("/(tabs)/prices")} testID="prices-mini">
            <View style={styles.miniRow}>
              <MaterialCommunityIcons name="cash-multiple" size={18} color="#B45309" />
              <Text style={[styles.miniLabel, { color: "#B45309" }]}>Prices</Text>
            </View>
            <Text style={styles.priceLine}>Rice: ₹{prices?.prices?.[0]?.price ?? 2520}</Text>
            <Text style={styles.priceLine}>Lemon: ₹{prices?.prices?.find((p: any) => p.crop === "Lemon")?.price ?? 6200}</Text>
          </Pressable>
        </View>

        {/* Crop Analysis */}
        <View style={styles.cropCard} testID="crop-analysis-card">
          <View style={styles.cropHeader}>
            <Ionicons name="camera-outline" size={22} color={colors.brand} />
            <Text style={styles.cropTitle}>Crop Analysis</Text>
          </View>
          <View style={styles.photoRow}>
            <Pressable style={styles.photoBtn} testID="upload-photo" onPress={() => router.push("/(tabs)/talk")}>
              <Ionicons name="folder-open-outline" size={22} color="#fff" />
              <Text style={styles.photoBtnText}>Upload Photo</Text>
            </Pressable>
            <Pressable style={styles.photoBtn} testID="take-photo" onPress={() => router.push("/(tabs)/talk")}>
              <Ionicons name="camera-outline" size={22} color="#fff" />
              <Text style={styles.photoBtnText}>Take Photo</Text>
            </Pressable>
          </View>
          <View style={styles.chipsWrap}>
            {SYMPTOMS.map((s) => {
              const on = selectedSymptoms.includes(s.key);
              return (
                <Pressable
                  key={s.key}
                  testID={`chip-${s.key}`}
                  style={[styles.chip, { backgroundColor: s.color }, on && { borderColor: colors.brand, borderWidth: 2 }]}
                  onPress={() => setSelectedSymptoms((p) => (p.includes(s.key) ? p.filter((k) => k !== s.key) : [...p, s.key]))}
                >
                  <View style={[styles.dot, { backgroundColor: s.dot }]} />
                  <Text style={styles.chipText}>{s.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={styles.describeBox} onPress={() => router.push("/(tabs)/talk")} testID="describe-input">
            <Ionicons name="mic-outline" size={18} color={colors.brand} />
            <Text style={styles.describePlaceholder}>Describe Problem...</Text>
          </Pressable>
          <Pressable style={styles.analyzeBtn} testID="analyze-btn" onPress={() => router.push("/(tabs)/talk")}>
            <Ionicons name="search" size={20} color="#fff" />
            <Text style={styles.analyzeText}>Analyze & Suggest</Text>
          </Pressable>
        </View>

        {/* My Lands */}
        <View style={styles.landsCard} testID="lands-card">
          <View style={styles.landsHeader}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <MaterialCommunityIcons name="terrain" size={22} color={colors.brand} />
              <Text style={styles.landsTitle}>My Lands</Text>
            </View>
            <Pressable onPress={() => router.push("/lands")} style={styles.addLand} testID="add-land-btn">
              <Ionicons name="add-circle-outline" size={20} color={colors.brand} />
              <Text style={styles.addLandText}>Add Land</Text>
            </Pressable>
          </View>
          {(lands.length ? lands : [{ id: "d1", name: "Land 1", crop: "Rice", acres: 2 }, { id: "d2", name: "Land 2", crop: "Groundnut", acres: 1 }]).slice(0, 3).map((l: any) => (
            <View key={l.id} style={styles.landRow}>
              <View>
                <Text style={styles.landName}>{l.name}</Text>
                <Text style={styles.landSub}>{l.crop} ({l.acres} {l.acres === 1 ? "Acre" : "Acres"})</Text>
              </View>
              <Ionicons name="ellipsis-vertical" size={20} color={colors.muted} />
            </View>
          ))}
        </View>

        {/* Quick actions */}
        <View style={styles.quickGrid}>
          {[
            { key: "schemes", icon: "document-text-outline", label: "Schemes", route: "/(tabs)/schemes" },
            { key: "community", icon: "people-outline", label: "Community", route: null },
            { key: "learn", icon: "school-outline", label: "Learn Farming", route: null },
          ].map((q) => (
            <Pressable
              key={q.key}
              testID={`quick-${q.key}`}
              style={styles.quickTile}
              onPress={() => q.route && router.push(q.route as any)}
            >
              <View style={styles.quickIconWrap}>
                <Ionicons name={q.icon as any} size={22} color={colors.brand} />
              </View>
              <Text style={styles.quickLabel}>{q.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    backgroundColor: colors.brand, paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  leaf: { fontSize: 20 },
  brand: { color: "#fff", fontSize: font.xl, fontWeight: "800" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  welcome: { color: "#fff", fontSize: font.md, maxWidth: 130 },
  avatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: "#fff" },

  scroll: { padding: spacing.lg, paddingBottom: 120 },

  alertCard: {
    backgroundColor: colors.peach, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md,
  },
  alertHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: spacing.sm },
  alertTitle: { fontWeight: "800", fontSize: font.md, color: "#B45309" },
  alertRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    backgroundColor: "#fff", padding: spacing.md, borderRadius: radius.md, marginTop: spacing.xs,
  },
  alertText: { fontSize: font.md, color: colors.onSurface, flex: 1 },

  twoCol: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.md },
  miniCard: { padding: spacing.lg, borderRadius: radius.lg },
  miniRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  miniLabel: { fontSize: font.md, fontWeight: "700" },
  bigTemp: { fontSize: 28, fontWeight: "800", color: colors.onSurface, marginTop: spacing.xs },
  miniSub: { fontSize: font.md, fontWeight: "700", marginTop: 2 },
  priceLine: { fontSize: font.md, color: colors.onSurface, marginTop: spacing.xs, fontWeight: "600" },

  cropCard: {
    backgroundColor: "#fff", borderRadius: radius.lg, borderWidth: 2, borderColor: colors.brand,
    padding: spacing.lg, marginBottom: spacing.md, ...shadow.card,
  },
  cropHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: spacing.md },
  cropTitle: { fontSize: font.xl, fontWeight: "800", color: colors.brand },
  photoRow: { flexDirection: "row", gap: spacing.md },
  photoBtn: {
    flex: 1, backgroundColor: colors.brand, padding: spacing.md, borderRadius: radius.md,
    alignItems: "center", gap: 4,
  },
  photoBtnText: { color: "#fff", fontWeight: "700", fontSize: font.md },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.md,
    paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: "transparent",
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { fontSize: font.base, color: colors.onSurface, fontWeight: "600" },
  describeBox: {
    flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.md,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md,
  },
  describePlaceholder: { color: colors.muted, fontSize: font.md },
  analyzeBtn: {
    marginTop: spacing.md, backgroundColor: colors.brandPrimary, padding: spacing.md,
    borderRadius: radius.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
  },
  analyzeText: { color: "#fff", fontWeight: "800", fontSize: font.lg },

  landsCard: { backgroundColor: colors.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md },
  landsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  landsTitle: { fontSize: font.xl, fontWeight: "800", color: colors.brand, marginLeft: 6 },
  addLand: { flexDirection: "row", alignItems: "center", gap: 4 },
  addLandText: { color: colors.brand, fontWeight: "700", fontSize: font.md },
  landRow: {
    backgroundColor: "#fff", padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.sm,
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
  },
  landName: { fontWeight: "800", fontSize: font.md, color: colors.onSurface },
  landSub: { fontSize: font.base, color: colors.muted, marginTop: 2 },

  quickGrid: { flexDirection: "row", gap: spacing.md, marginTop: spacing.xs },
  quickTile: {
    flex: 1, backgroundColor: "#fff", padding: spacing.md, borderRadius: radius.md, alignItems: "center",
    ...shadow.card,
  },
  quickIconWrap: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center", marginBottom: spacing.xs,
  },
  quickLabel: { fontSize: font.base, color: colors.brand, fontWeight: "700" },
});
