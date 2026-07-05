import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl, TextInput, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Speech from "expo-speech";
import { colors, spacing, radius, font, shadow } from "@/src/theme";
import { api, store } from "@/src/api";
import ProfileDrawer from "@/src/components/ProfileDrawer";
import VoiceListenModal from "@/src/components/VoiceListenModal";

const SYMPTOMS = [
  { key: "yellow", label: "Yellow Leaves" },
  { key: "spots", label: "Spots on Leaves" },
  { key: "holes", label: "Holes in Leaves" },
  { key: "wilt", label: "Wilting" },
  { key: "healthy", label: "Looks Healthy" },
];

const QUICK = [
  { key: "schemes", icon: "document-text-outline", label: "Schemes", route: "/(tabs)/schemes" },
  { key: "soil", icon: "flask-outline", label: "Soil Test", route: "/menu/soil" },
  { key: "fert", icon: "leaf-outline", label: "Fertilizer\nGuide", route: "/menu/fertilizer" },
  { key: "pest", icon: "bug-outline", label: "Pest Guide", route: "/menu/pest" },
  { key: "community", icon: "people-outline", label: "Community", route: "/menu/community" },
];

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [weather, setWeather] = useState<any>(null);
  const [prices, setPrices] = useState<any>(null);
  const [lands, setLands] = useState<any[]>([]);
  const [lang, setLang] = useState("te");
  const [refreshing, setRefreshing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  // Crop diagnosis state (INLINE on Home)
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [attachedImageB64, setAttachedImageB64] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);

  const load = useCallback(async () => {
    const u = await store.getUser();
    const l = await store.getLanguage();
    setUser(u); setLang(l);
    const [w, p, lds] = await Promise.all([
      api.weather().catch(() => null),
      api.prices().catch(() => null),
      u ? api.lands(u.id).catch(() => []) : Promise.resolve([]),
    ]);
    setWeather(w); setPrices(p); setLands(lds || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const pickPhoto = async (fromCamera: boolean) => {
    try {
      const perm = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const res = fromCamera
        ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 })
        : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6 });
      if (res.canceled) return;
      const a = res.assets[0];
      if (a.base64) setAttachedImageB64(a.base64);
    } catch (e) {}
  };

  const analyze = async () => {
    setAnalyzing(true);
    setResult(null);
    try {
      const symptomsLabels = selectedSymptoms.map((k) => SYMPTOMS.find((s) => s.key === k)?.label || k);
      let res: any;
      if (attachedImageB64) {
        res = await api.diagnose({
          image_base64: attachedImageB64,
          symptoms: symptomsLabels,
          description,
          language: lang,
          user_id: user?.id,
        });
      } else {
        // text-only via chat
        const symptomText = symptomsLabels.length ? `Symptoms: ${symptomsLabels.join(", ")}. ` : "";
        const chat = await api.chat({
          session_id: `home-${Date.now()}`,
          message: symptomText + (description || "Please diagnose my crop."),
          language: lang,
          user_id: user?.id,
        });
        res = {
          disease: "Crop analysis",
          confidence: chat.confidence || 85,
          advice: chat.reply,
          needs_verification: chat.needs_verification,
          follow_up_questions: chat.follow_up_questions,
        };
      }
      setResult(res);
      try { Speech.speak(res.advice, { language: lang === "te" ? "te-IN" : lang === "hi" ? "hi-IN" : "en-IN", rate: 0.9 }); } catch {}
    } catch (e: any) {
      setResult({ disease: "Error", advice: e?.message || "Analysis failed. Please try again." });
    } finally {
      setAnalyzing(false);
    }
  };

  const resetAnalysis = () => {
    setResult(null);
    setAttachedImageB64(null);
    setDescription("");
    setSelectedSymptoms([]);
  };

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoIcon}>
            <FontAwesome5 name="seedling" size={20} color="#fff" />
          </View>
          <View>
            <Text style={styles.brand}>Kisan AI</Text>
            <Text style={styles.tagline}>Smart Farming Companion</Text>
          </View>
        </View>
        <Pressable onPress={() => setDrawerOpen(true)} style={styles.hamburgerBtn} testID="hamburger-btn">
          <View style={styles.hambDot} />
          <Ionicons name="menu" size={26} color="#fff" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
      >
        {/* Big alert banner */}
        <Pressable style={styles.alertBanner} testID="alert-banner">
          <Text style={styles.megaphone}>📢</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.alertTitle}>Heavy Rainfall Warning Tomorrow</Text>
            <Text style={styles.alertBody}>Take necessary precautions in your fields</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#B45309" />
        </Pressable>

        {/* Weather + Prices side-by-side */}
        <View style={styles.twoCol}>
          <Pressable style={styles.wxCard} onPress={() => router.push("/(tabs)/weather")} testID="weather-card">
            <View style={styles.wxRow}>
              <MaterialCommunityIcons name="weather-pouring" size={26} color={colors.brand} />
              <Text style={styles.wxLabel}>Weather</Text>
            </View>
            <Text style={styles.wxTemp}>{weather?.current?.temp != null ? `${Math.round(weather.current.temp)}°C` : "--"}</Text>
            <Text style={styles.wxCond}>{weather?.current?.rain_prob >= 50 ? "Light Rain" : "Partly Sunny"}</Text>
            <Text style={styles.wxSmall}>Humidity {weather?.current?.humidity ?? 82}% | Wind {Math.round(weather?.current?.wind_speed ?? 12)} km/h</Text>
            <Text style={styles.wxSmall}>Rain Chance {weather?.current?.rain_prob ?? 70}%</Text>
          </Pressable>

          <Pressable style={styles.priceCard} onPress={() => router.push("/(tabs)/prices")} testID="prices-card">
            <Text style={styles.priceHeader}>Market Prices <Text style={styles.priceUnit}>(₹/Quintal)</Text></Text>
            {(prices?.prices || []).slice(0, 4).map((p: any) => (
              <View key={p.crop} style={styles.priceLine}>
                <Text style={styles.priceCrop}>{p.crop.split(" ")[0]}</Text>
                <Text style={styles.priceVal}>₹{p.price.toLocaleString()}</Text>
              </View>
            ))}
            <Text style={styles.priceLink}>View all prices &gt;</Text>
          </Pressable>
        </View>

        {/* Crop Diagnosis — INLINE */}
        <View style={styles.diagCard} testID="crop-diagnosis-card">
          <View style={styles.diagHeader}>
            <Text style={styles.diagTitle}>Crop Diagnosis (AI)</Text>
            <Pressable><Text style={styles.howLink}>How it works?</Text></Pressable>
          </View>

          {!result ? (
            <>
              <View style={styles.photoRow}>
                <Pressable style={[styles.photoBtn, { backgroundColor: colors.brand }]} onPress={() => pickPhoto(false)} testID="upload-photo">
                  <Ionicons name="cloud-upload-outline" size={22} color="#fff" />
                  <Text style={styles.photoBtnText}>Upload Photo</Text>
                </Pressable>
                <Pressable style={[styles.photoBtn, { backgroundColor: colors.brandSecondary }]} onPress={() => pickPhoto(true)} testID="take-photo">
                  <Ionicons name="camera-outline" size={22} color={colors.onBrandSecondary} />
                  <Text style={[styles.photoBtnText, { color: colors.onBrandSecondary }]}>Take Photo</Text>
                </Pressable>
              </View>

              {attachedImageB64 && (
                <View style={styles.attachedRow} testID="attached-preview">
                  <Image source={{ uri: `data:image/jpeg;base64,${attachedImageB64}` }} style={styles.attachedImg} />
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={{ fontWeight: "700", color: colors.brand }}>Photo attached ✓</Text>
                    <Text style={styles.attachedSub}>Ready to analyze</Text>
                  </View>
                  <Pressable onPress={() => setAttachedImageB64(null)}><Ionicons name="close-circle" size={22} color={colors.error} /></Pressable>
                </View>
              )}

              <Text style={styles.chooseLabel}>Choose Symptom <Text style={styles.chooseSub}>(or describe in voice)</Text></Text>

              <View style={styles.chipsWrap}>
                {SYMPTOMS.map((s) => {
                  const on = selectedSymptoms.includes(s.key);
                  return (
                    <Pressable
                      key={s.key}
                      testID={`chip-${s.key}`}
                      style={[styles.chip, on && styles.chipOn]}
                      onPress={() => setSelectedSymptoms((p) => (p.includes(s.key) ? p.filter((k) => k !== s.key) : [...p, s.key]))}
                    >
                      <Text style={[styles.chipText, on && { color: "#fff" }]}>{s.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.describeRow}>
                <Pressable style={styles.micBtn} onPress={() => setVoiceOpen(true)} testID="describe-mic">
                  <Ionicons name="mic" size={20} color={colors.brand} />
                </Pressable>
                <TextInput
                  testID="describe-input"
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Describe your problem..."
                  placeholderTextColor={colors.muted}
                  style={styles.describeInput}
                  multiline
                />
              </View>

              <Pressable style={styles.analyzeBtn} onPress={analyze} disabled={analyzing} testID="analyze-btn">
                {analyzing ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="search" size={20} color="#fff" />
                    <Text style={styles.analyzeText}>Analyze & Suggest</Text>
                  </>
                )}
              </Pressable>
            </>
          ) : (
            /* RESULT INLINE */
            <View style={styles.resultBox} testID="diag-result">
              <View style={styles.resultHeader}>
                <View style={styles.resultBadge}>
                  <Ionicons name="checkmark-circle" size={18} color="#fff" />
                  <Text style={styles.resultBadgeText}>Diagnosis Ready</Text>
                </View>
                <Text style={styles.resultConf}>{result.confidence || 85}%</Text>
              </View>
              <Text style={styles.resultDisease}>{result.disease}</Text>
              <Text style={styles.resultAdvice}>{result.advice}</Text>

              {result.needs_verification && result.follow_up_questions?.length > 0 && (
                <View style={styles.verifyBox}>
                  <Text style={styles.verifyTitle}>🛡️ Confirm with 2 quick questions:</Text>
                  {result.follow_up_questions.slice(0, 2).map((q: string, i: number) => (
                    <Text key={i} style={styles.qLine}>• {q}</Text>
                  ))}
                  <Pressable style={styles.chatBtn} onPress={() => router.push("/(tabs)/talk")} testID="continue-in-chat">
                    <Text style={styles.chatBtnText}>Continue in AI Chat →</Text>
                  </Pressable>
                </View>
              )}

              <View style={styles.resultActions}>
                <Pressable style={styles.saveBtn} testID="save-report" onPress={async () => {
                  try {
                    if (!user) return;
                    await api.saveReport({
                      user_id: user.id,
                      disease: result.disease,
                      confidence: result.confidence || 85,
                      advice: result.advice,
                    });
                    setResult({ ...result, saved: true });
                  } catch {}
                }}>
                  <Ionicons name={result.saved ? "checkmark" : "bookmark-outline"} size={18} color={colors.brand} />
                  <Text style={styles.saveText}>{result.saved ? "Saved" : "Save Report"}</Text>
                </Pressable>
                <Pressable style={styles.newBtn} onPress={resetAnalysis} testID="new-analysis">
                  <Ionicons name="refresh" size={18} color="#fff" />
                  <Text style={styles.newText}>New Analysis</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {/* My Lands */}
        <View style={styles.landsCard} testID="lands-card">
          <View style={styles.landsHeader}>
            <Text style={styles.landsTitle}>My Lands</Text>
            <Pressable onPress={() => router.push("/lands")}><Text style={styles.viewAll}>View All</Text></Pressable>
          </View>
          {(lands.length ? lands : [
            { id: "d1", name: "Rajananna Field", crop: "Rice", acres: 2.5 },
            { id: "d2", name: "West Field", crop: "Groundnut", acres: 1.2 },
          ]).slice(0, 3).map((l: any, idx: number) => (
            <Pressable key={l.id} style={styles.landRow} onPress={() => router.push("/lands")} testID={`home-land-${idx}`}>
              <Text style={styles.landIdx}>{idx + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.landName}>{l.name}</Text>
              </View>
              <Text style={styles.landCrop}>{l.crop}</Text>
              <Text style={styles.landAcres}>{l.acres} Acres</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
          <Pressable style={styles.addLandBtn} onPress={() => router.push("/lands")} testID="add-land-btn">
            <Ionicons name="add" size={18} color={colors.brand} />
            <Text style={styles.addLandText}>Add New Land</Text>
          </Pressable>
        </View>

        {/* Quick Actions - 5 tiles */}
        <Text style={styles.qaHeader}>Quick Actions</Text>
        <View style={styles.qaGrid}>
          {QUICK.map((q) => (
            <Pressable
              key={q.key}
              testID={`quick-${q.key}`}
              style={styles.qaTile}
              onPress={() => router.push(q.route as any)}
            >
              <View style={styles.qaIconWrap}>
                <Ionicons name={q.icon as any} size={22} color={colors.brand} />
              </View>
              <Text style={styles.qaLabel} numberOfLines={2}>{q.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <ProfileDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} user={user} />
      <VoiceListenModal
        visible={voiceOpen}
        lang={lang}
        onClose={() => setVoiceOpen(false)}
        onTranscript={(t) => setDescription((d) => (d ? d + " " + t : t))}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    backgroundColor: colors.brand, paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  logoIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandDark, alignItems: "center", justifyContent: "center" },
  brand: { color: "#fff", fontSize: font.xl, fontWeight: "800" },
  tagline: { color: "#C8E6C9", fontSize: font.sm, fontWeight: "600" },
  hamburgerBtn: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: colors.brandDark,
    alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(255,255,255,0.3)",
  },
  hambDot: { position: "absolute", top: 4, right: 4, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.error },

  scroll: { padding: spacing.md, paddingBottom: 120 },

  alertBanner: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: "#FFF3E0",
    borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, borderLeftWidth: 4, borderLeftColor: "#FF9800",
  },
  megaphone: { fontSize: 26 },
  alertTitle: { fontSize: font.md, fontWeight: "800", color: "#212121" },
  alertBody: { fontSize: font.base, color: colors.muted, marginTop: 2 },

  twoCol: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.md },
  wxCard: { flex: 1, backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadow.card },
  wxRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  wxLabel: { color: colors.brand, fontWeight: "800", fontSize: font.md },
  wxTemp: { fontSize: 32, fontWeight: "800", color: colors.onSurface, marginTop: 4 },
  wxCond: { fontSize: font.base, color: colors.muted, fontWeight: "600" },
  wxSmall: { fontSize: font.sm, color: colors.muted, marginTop: 4 },

  priceCard: { flex: 1, backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadow.card },
  priceHeader: { fontSize: font.md, fontWeight: "800", color: colors.brand },
  priceUnit: { fontSize: font.sm, color: colors.muted, fontWeight: "500" },
  priceLine: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  priceCrop: { fontSize: font.base, color: colors.onSurface },
  priceVal: { fontSize: font.base, color: colors.onSurface, fontWeight: "700" },
  priceLink: { color: colors.brand, fontSize: font.base, fontWeight: "700", marginTop: spacing.xs },

  diagCard: { backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md, ...shadow.card },
  diagHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  diagTitle: { fontSize: font.xl, fontWeight: "800", color: colors.brand },
  howLink: { color: colors.brand, fontSize: font.base, fontWeight: "600" },
  photoRow: { flexDirection: "row", gap: spacing.md },
  photoBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, padding: spacing.md, borderRadius: radius.md },
  photoBtnText: { color: "#fff", fontWeight: "800", fontSize: font.md },

  attachedRow: { flexDirection: "row", alignItems: "center", marginTop: spacing.md, backgroundColor: colors.surfaceTertiary, borderRadius: radius.md, padding: spacing.sm },
  attachedImg: { width: 48, height: 48, borderRadius: radius.sm },
  attachedSub: { fontSize: font.base, color: colors.muted },

  chooseLabel: { marginTop: spacing.md, fontSize: font.md, fontWeight: "800", color: colors.brand },
  chooseSub: { color: colors.muted, fontWeight: "500", fontSize: font.base },

  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 10, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff" },
  chipOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: font.base, color: colors.onSurface, fontWeight: "600" },

  describeRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: 4, backgroundColor: "#fff" },
  micBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center" },
  describeInput: { flex: 1, fontSize: font.md, color: colors.onSurface, paddingVertical: spacing.sm, minHeight: 40 },

  analyzeBtn: { marginTop: spacing.md, backgroundColor: colors.brand, padding: spacing.md, borderRadius: radius.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  analyzeText: { color: "#fff", fontWeight: "800", fontSize: font.lg },

  resultBox: { padding: spacing.md, backgroundColor: colors.surfaceTertiary, borderRadius: radius.md, borderWidth: 1, borderColor: colors.brand },
  resultHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  resultBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.brand, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill },
  resultBadgeText: { color: "#fff", fontSize: font.sm, fontWeight: "800" },
  resultConf: { fontSize: font.xl, fontWeight: "800", color: colors.brand },
  resultDisease: { fontSize: font.xl, fontWeight: "800", color: colors.onSurface, marginTop: spacing.sm },
  resultAdvice: { fontSize: font.md, color: colors.onSurface, lineHeight: 22, marginTop: spacing.sm },
  verifyBox: { marginTop: spacing.md, backgroundColor: "#FFF3E0", borderLeftWidth: 4, borderLeftColor: colors.brandSecondary, padding: spacing.md, borderRadius: radius.sm },
  verifyTitle: { fontWeight: "800", color: "#B45309" },
  qLine: { color: colors.onSurface, fontSize: font.base, marginTop: 4 },
  chatBtn: { marginTop: spacing.sm, alignSelf: "flex-start" },
  chatBtnText: { color: colors.brand, fontWeight: "800", fontSize: font.md },
  resultActions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  saveBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, padding: spacing.md, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.brand, backgroundColor: "#fff" },
  saveText: { color: colors.brand, fontWeight: "800" },
  newBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, padding: spacing.md, borderRadius: radius.pill, backgroundColor: colors.brand },
  newText: { color: "#fff", fontWeight: "800" },

  landsCard: { backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md, ...shadow.card },
  landsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm },
  landsTitle: { fontSize: font.xl, fontWeight: "800", color: colors.brand },
  viewAll: { color: colors.brand, fontWeight: "700" },
  landRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  landIdx: { width: 22, textAlign: "center", fontWeight: "800", color: colors.brand, fontSize: font.md },
  landName: { fontSize: font.md, color: colors.onSurface, fontWeight: "700" },
  landCrop: { fontSize: font.base, color: colors.muted, marginRight: spacing.sm },
  landAcres: { fontSize: font.base, color: colors.onSurface, fontWeight: "600", marginRight: spacing.sm },
  addLandBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: spacing.md },
  addLandText: { color: colors.brand, fontWeight: "800", fontSize: font.md },

  qaHeader: { fontSize: font.xl, fontWeight: "800", color: colors.brand, marginTop: spacing.xs, marginBottom: spacing.sm, paddingHorizontal: 2 },
  qaGrid: { flexDirection: "row", gap: spacing.sm },
  qaTile: { flex: 1, backgroundColor: "#fff", padding: spacing.sm, borderRadius: radius.md, alignItems: "center", borderWidth: 1, borderColor: colors.border, minHeight: 88 },
  qaIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  qaLabel: { fontSize: 11, color: colors.onSurface, fontWeight: "700", textAlign: "center" },
});
