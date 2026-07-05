import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, radius, font, shadow, images } from "@/src/theme";
import { api } from "@/src/api";

const WCODE_ICON = (code: number) => {
  if (code === 0) return "sunny-outline";
  if ([1, 2].includes(code)) return "partly-sunny-outline";
  if (code === 3) return "cloud-outline";
  if ([45, 48].includes(code)) return "cloud-outline";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "rainy-outline";
  if ([95, 96, 99].includes(code)) return "thunderstorm-outline";
  return "cloud-outline";
};

const WCODE_LABEL = (code: number) => {
  if (code === 0) return "Clear";
  if ([1, 2, 3].includes(code)) return "Partly Cloudy";
  if ([45, 48].includes(code)) return "Foggy";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "Rain";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Cloudy";
};

export default function Weather() {
  const [w, setW] = useState<any>(null);
  const [selectedIdx, setSelectedIdx] = useState(1);

  useEffect(() => { api.weather().then(setW).catch(() => {}); }, []);

  if (!w) {
    return (
      <SafeAreaView edges={["top"]} style={styles.root}>
        <ActivityIndicator style={{ marginTop: 200 }} color={colors.brand} size="large" />
      </SafeAreaView>
    );
  }

  const cur = w.current;
  const alertCritical = w.alert && (w.alert.level === "warning" || cur.rain_prob > 70);

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <View style={styles.topBar}>
        <Image source={{ uri: images.farmerAvatar }} style={styles.avatar} />
        <Text style={styles.brand}>Kisan AI</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {alertCritical && (
          <View style={styles.alertBanner} testID="rain-alert">
            <View style={styles.alertIcon}>
              <Ionicons name="warning" size={24} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>{w.alert?.title || "Heavy Rain Alert"}</Text>
              <Text style={styles.alertBody}>
                {w.alert?.message ||
                  "Intense rain and cyclone risks detected in your region within 6 hours. Secure your equipment and livestock immediately."}
              </Text>
            </View>
          </View>
        )}

        {/* Hero */}
        <LinearGradient colors={["#DBEAFE", "#EFF6FF"]} style={styles.hero}>
          <View style={styles.locRow}>
            <Ionicons name="location-outline" size={16} color={colors.info} />
            <Text style={styles.locText}>{w.location?.name}</Text>
          </View>
          <View style={styles.heroRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTemp}>{Math.round(cur.temp || 0)}°C</Text>
              <Text style={styles.heroCond}>{WCODE_LABEL(cur.weather_code)}</Text>
              <Text style={styles.heroSub}>Rain Probability</Text>
              <Text style={styles.heroBig}>{cur.rain_prob || 0}%</Text>
            </View>
            <Ionicons name={WCODE_ICON(cur.weather_code) as any} size={100} color={colors.info} />
          </View>
        </LinearGradient>

        <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.md }}>
          <View style={[styles.smallCard, { flex: 1 }]}>
            <View style={styles.smallRow}>
              <Ionicons name="water-outline" size={20} color={colors.info} />
              <Text style={styles.smallLabel}>High</Text>
            </View>
            <Text style={styles.smallName}>Humidity</Text>
            <Text style={styles.smallValue}>{cur.humidity ?? 78}%</Text>
          </View>
          <View style={[styles.smallCard, { flex: 1 }]}>
            <View style={styles.smallRow}>
              <MaterialCommunityIcons name="weather-windy" size={20} color={colors.info} />
              <Text style={styles.smallLabel}>Moderate</Text>
            </View>
            <Text style={styles.smallName}>Wind Speed</Text>
            <Text style={styles.smallValue}>{Math.round(cur.wind_speed ?? 18)} km/h</Text>
          </View>
        </View>

        {/* Advice card */}
        <View style={styles.adviceCard}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={styles.adviceIconWrap}>
              <MaterialCommunityIcons name="sprout" size={20} color="#fff" />
            </View>
            <Text style={styles.adviceTitle}>Agricultural Action</Text>
          </View>
          <Text style={styles.adviceIntro}>Based on the {cur.rain_prob || 0}% rain probability and wind speed of {Math.round(cur.wind_speed || 0)} km/h:</Text>
          <View style={styles.criticalBox}>
            <Text style={styles.criticalLabel}>CRITICAL ADVICE</Text>
            <Text style={styles.criticalTitle}>Avoid pesticide spraying today.</Text>
            <Text style={styles.criticalBody}>Rain will wash away chemicals, leading to financial loss and reduced crop protection.</Text>
          </View>
        </View>

        {/* Next 24 hours */}
        <Text style={styles.sectionTitle}>Next 24 Hours</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingVertical: spacing.sm }}>
          {(w.hourly || []).slice(0, 12).map((h: any, i: number) => {
            const on = i === selectedIdx;
            const time = new Date(h.time).toTimeString().slice(0, 5);
            return (
              <Pressable
                key={i}
                testID={`hour-${i}`}
                style={[styles.hourPill, on && { backgroundColor: colors.brand }]}
                onPress={() => setSelectedIdx(i)}
              >
                <Text style={[styles.hourTime, on && { color: "#fff" }]}>{time}</Text>
                <Ionicons name={WCODE_ICON(h.code) as any} size={22} color={on ? "#fff" : colors.info} />
                <Text style={[styles.hourTemp, on && { color: "#fff" }]}>{Math.round(h.temp)}°</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.soilRow}>
          <View style={styles.soilIcon}>
            <Ionicons name="water" size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.muted, fontSize: font.base }}>Soil Moisture</Text>
            <Text style={styles.soilValue}>Adequate (62%)</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  topBar: { flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: spacing.md },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  brand: { fontSize: font.xl, fontWeight: "800", color: colors.brand },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: 120 },

  alertBanner: { flexDirection: "row", gap: spacing.md, backgroundColor: colors.errorBg, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md },
  alertIcon: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.error, alignItems: "center", justifyContent: "center" },
  alertTitle: { fontSize: font.lg, fontWeight: "800", color: colors.error },
  alertBody: { fontSize: font.base, color: colors.onSurface, marginTop: 2, lineHeight: 18 },

  hero: { borderRadius: radius.lg, padding: spacing.lg, ...shadow.card },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  locText: { color: colors.info, fontWeight: "700", fontSize: font.md },
  heroRow: { flexDirection: "row", alignItems: "center", marginTop: spacing.sm },
  heroTemp: { fontSize: 56, fontWeight: "800", color: colors.onSurface },
  heroCond: { fontSize: font.lg, color: colors.muted, fontWeight: "600" },
  heroSub: { fontSize: font.base, color: colors.info, marginTop: spacing.md },
  heroBig: { fontSize: 32, fontWeight: "800", color: colors.info },

  smallCard: { backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  smallRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  smallLabel: { color: colors.muted, fontSize: font.sm, fontWeight: "600" },
  smallName: { color: colors.muted, fontSize: font.base, marginTop: spacing.xs },
  smallValue: { fontSize: font.xl, fontWeight: "800", color: colors.onSurface, marginTop: 2 },

  adviceCard: { backgroundColor: "#F0FDF4", borderWidth: 1, borderColor: colors.brand, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.md },
  adviceIconWrap: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  adviceTitle: { fontSize: font.lg, fontWeight: "800", color: colors.brand },
  adviceIntro: { fontSize: font.base, color: colors.onSurface, marginTop: spacing.sm },
  criticalBox: { borderLeftWidth: 4, borderLeftColor: colors.warning, paddingLeft: spacing.md, marginTop: spacing.md },
  criticalLabel: { color: colors.warning, fontSize: font.sm, fontWeight: "800", letterSpacing: 1 },
  criticalTitle: { fontSize: font.lg, fontWeight: "800", color: colors.onSurface, marginTop: 2 },
  criticalBody: { fontSize: font.base, color: colors.muted, marginTop: spacing.xs, lineHeight: 18 },

  sectionTitle: { fontSize: font.xl, fontWeight: "800", color: colors.onSurface, marginTop: spacing.lg },
  hourPill: { alignItems: "center", justifyContent: "center", width: 72, paddingVertical: spacing.md, borderRadius: radius.pill, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, gap: 4, flexShrink: 0 },
  hourTime: { fontSize: font.sm, color: colors.muted, fontWeight: "700" },
  hourTemp: { fontSize: font.lg, color: colors.onSurface, fontWeight: "800" },

  soilRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md, marginTop: spacing.md, borderWidth: 1, borderColor: colors.border },
  soilIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.info, alignItems: "center", justifyContent: "center" },
  soilValue: { fontSize: font.lg, fontWeight: "800", color: colors.onSurface },
});
