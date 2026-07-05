import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, KeyboardAvoidingView, Platform } from "react-native";
import { Image } from "expo-image";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, radius, font, shadow, images } from "@/src/theme";
import { api, store } from "@/src/api";

const LAND_IMG: Record<string, string> = {
  Rice: images.riceField,
  Groundnut: images.groundnutField,
  Lemon: images.lemonTree,
};

export default function Lands() {
  const router = useRouter();
  const [lands, setLands] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [crop, setCrop] = useState("Rice");
  const [acres, setAcres] = useState("2");
  const [ownership, setOwnership] = useState("own");
  const [location, setLocation] = useState("Vijayawada, AP");

  const load = useCallback(async () => {
    const u = await store.getUser();
    setUser(u);
    if (u) {
      const l = await api.lands(u.id).catch(() => []);
      setLands(l || []);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addLand = async () => {
    if (!user || !name.trim()) return;
    await api.createLand({
      user_id: user.id,
      name: name.trim(),
      crop,
      acres: parseFloat(acres) || 1,
      ownership,
      location,
      image_url: LAND_IMG[crop] || images.riceField,
    });
    setShowAdd(false);
    setName("");
    load();
  };

  const deleteLand = async (id: string) => {
    await api.deleteLand(id);
    load();
  };

  const totalAcres = lands.reduce((s, l) => s + (l.acres || 0), 0);
  const cropTypes = new Set(lands.map((l) => l.crop)).size;

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} testID="back-btn"><Ionicons name="arrow-back" size={26} color={colors.brand} /></Pressable>
        <Image source={{ uri: images.farmerAvatar }} style={styles.avatar} />
        <Text style={styles.brand}>Kisan AI</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.syncRow}>
          <View style={styles.syncPill}>
            <Ionicons name="cloud-done" size={16} color={colors.success} />
            <View>
              <Text style={styles.syncTitle}>Cloud Synced</Text>
              <Text style={styles.syncSub}>Last backup: 2 mins ago</Text>
            </View>
          </View>
          <View style={styles.offlinePill}>
            <View style={styles.dot} />
            <Text style={styles.offlineText}>Offline Ready</Text>
          </View>
        </View>

        <Text style={styles.hTitle}>My Lands</Text>
        <Text style={styles.hSub}>Manage your agricultural assets and crop cycles.</Text>

        <View style={styles.statsRow}>
          <View style={[styles.stat, { backgroundColor: "#DCFCE7" }]}>
            <MaterialCommunityIcons name="tractor" size={24} color="#166534" />
            <Text style={styles.statLabel}>Total Area</Text>
            <Text style={styles.statValue}>{totalAcres.toFixed(1)} <Text style={styles.statUnit}>Acres</Text></Text>
          </View>
          <View style={[styles.stat, { backgroundColor: "#FEF3C7" }]}>
            <MaterialCommunityIcons name="sprout" size={24} color="#B45309" />
            <Text style={styles.statLabel}>Active Crops</Text>
            <Text style={styles.statValue}>{String(cropTypes).padStart(2, "0")} <Text style={styles.statUnit}>Types</Text></Text>
          </View>
        </View>

        <View style={styles.estatesHeader}>
          <Text style={styles.estatesTitle}>Your Estates</Text>
          <Pressable><Text style={styles.showAll}>Show All</Text></Pressable>
        </View>

        {lands.length === 0 && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No lands yet. Add your first plot below 👇</Text>
          </View>
        )}

        {lands.map((l) => (
          <View key={l.id} style={[styles.landCard, l.ownership === "lease" && { backgroundColor: "#F0FDF4" }]} testID={`land-${l.id}`}>
            <Image source={{ uri: l.image_url || images.riceField }} style={styles.landImg} />
            <View style={{ flex: 1, padding: spacing.md }}>
              <View style={styles.landRow}>
                <View style={[styles.ownershipPill, { backgroundColor: l.ownership === "lease" ? "#FEF3C7" : colors.brandTertiary }]}>
                  <Text style={[styles.ownershipText, { color: l.ownership === "lease" ? "#B45309" : colors.brand }]}>
                    {l.ownership === "lease" ? "Lease Land" : "Own Land"}
                  </Text>
                </View>
                <Pressable onPress={() => deleteLand(l.id)} testID={`del-${l.id}`}>
                  <Ionicons name="ellipsis-vertical" size={20} color={colors.muted} />
                </Pressable>
              </View>
              <Text style={styles.landName}>{l.name}</Text>
              <View style={styles.landMeta}>
                <View style={styles.metaItem}><MaterialCommunityIcons name="ruler-square" size={14} color={colors.muted} /><Text style={styles.metaText}>{l.acres} Acres</Text></View>
                <View style={styles.metaItem}><MaterialCommunityIcons name="sprout-outline" size={14} color={colors.muted} /><Text style={styles.metaText}>{l.crop}</Text></View>
              </View>
              <View style={styles.divider} />
              <View style={styles.landRow}>
                <View style={styles.metaItem}><Ionicons name="location-outline" size={14} color={colors.muted} /><Text style={styles.metaText}>{l.location || "—"}</Text></View>
                <View style={[styles.detailsBtn, { backgroundColor: l.ownership === "lease" ? "#E5E7EB" : colors.brand }]}>
                  <Text style={{ color: l.ownership === "lease" ? colors.onSurface : "#fff", fontWeight: "700", fontSize: font.sm }}>{l.ownership === "lease" ? "Manage" : "Details →"}</Text>
                </View>
              </View>
            </View>
          </View>
        ))}

        <Pressable style={styles.addCard} onPress={() => setShowAdd(true)} testID="add-land-cta">
          <View style={styles.plusCircle}><Ionicons name="add" size={32} color="#fff" /></View>
          <Text style={styles.addTitle}>Add New Land</Text>
          <Text style={styles.addSub}>Register a new plot or lease agreement</Text>
        </Pressable>
      </ScrollView>

      <Modal transparent visible={showAdd} animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalRoot}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add New Land</Text>
            <Text style={styles.formLabel}>Name</Text>
            <TextInput testID="land-name" value={name} onChangeText={setName} style={styles.formInput} placeholder="North Valley Farm" placeholderTextColor={colors.muted} />
            <Text style={styles.formLabel}>Crop</Text>
            <View style={styles.cropRow}>
              {["Rice", "Groundnut", "Lemon", "Cotton", "Chilli"].map((c) => (
                <Pressable key={c} testID={`crop-${c}`} style={[styles.cropChip, crop === c && styles.cropChipOn]} onPress={() => setCrop(c)}>
                  <Text style={[styles.cropChipText, crop === c && { color: "#fff" }]}>{c}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.formLabel}>Acres</Text>
            <TextInput testID="land-acres" value={acres} onChangeText={setAcres} keyboardType="decimal-pad" style={styles.formInput} />
            <Text style={styles.formLabel}>Ownership</Text>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              {["own", "lease"].map((o) => (
                <Pressable key={o} testID={`own-${o}`} style={[styles.cropChip, ownership === o && styles.cropChipOn]} onPress={() => setOwnership(o)}>
                  <Text style={[styles.cropChipText, ownership === o && { color: "#fff" }]}>{o === "own" ? "Own" : "Lease"}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.formLabel}>Location</Text>
            <TextInput testID="land-loc" value={location} onChangeText={setLocation} style={styles.formInput} />
            <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.lg }}>
              <Pressable style={[styles.modalBtn, { backgroundColor: "#E5E7EB" }]} onPress={() => setShowAdd(false)}>
                <Text style={{ fontWeight: "800", color: colors.onSurface }}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.modalBtn, { backgroundColor: colors.brand }]} onPress={addLand} testID="save-land">
                <Text style={{ fontWeight: "800", color: "#fff" }}>Save</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  topBar: { flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: spacing.md },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  brand: { fontSize: font.xl, fontWeight: "800", color: colors.brand },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: 120 },

  syncRow: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, backgroundColor: colors.surfaceTertiary, borderRadius: radius.pill },
  syncPill: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  syncTitle: { fontSize: font.md, fontWeight: "800", color: colors.brand },
  syncSub: { fontSize: font.sm, color: colors.muted },
  offlinePill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#DCFCE7", paddingHorizontal: spacing.md, borderRadius: radius.pill },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success },
  offlineText: { color: "#166534", fontWeight: "700", fontSize: font.sm },

  hTitle: { fontSize: font.xxxl, fontWeight: "800", color: colors.onSurface, marginTop: spacing.lg },
  hSub: { fontSize: font.md, color: colors.muted, marginTop: spacing.xs },
  statsRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg },
  stat: { flex: 1, borderRadius: radius.lg, padding: spacing.md },
  statLabel: { fontSize: font.md, color: colors.muted, marginTop: spacing.sm, fontWeight: "600" },
  statValue: { fontSize: 30, fontWeight: "800", color: colors.brand, marginTop: 2 },
  statUnit: { fontSize: font.md, color: colors.muted, fontWeight: "600" },

  estatesHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.xl, marginBottom: spacing.md },
  estatesTitle: { fontSize: font.xl, fontWeight: "800", color: colors.onSurface },
  showAll: { color: colors.brand, fontWeight: "700" },
  emptyBox: { padding: spacing.lg, alignItems: "center", backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  emptyText: { color: colors.muted },

  landCard: { backgroundColor: "#fff", borderRadius: radius.lg, marginBottom: spacing.md, overflow: "hidden", ...shadow.card },
  landImg: { height: 140, width: "100%" },
  landRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ownershipPill: { paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.pill },
  ownershipText: { fontSize: font.sm, fontWeight: "800" },
  landName: { fontSize: font.xxl, fontWeight: "800", color: colors.onSurface, marginTop: spacing.xs },
  landMeta: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.xs },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { color: colors.muted, fontSize: font.base },
  divider: { height: 1, backgroundColor: colors.border, borderStyle: "dashed", marginVertical: spacing.md },
  detailsBtn: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },

  addCard: { borderWidth: 2, borderColor: colors.brand, borderStyle: "dashed", borderRadius: radius.lg, padding: spacing.xl, alignItems: "center", marginTop: spacing.md },
  plusCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  addTitle: { fontSize: font.xl, fontWeight: "800", color: colors.brand },
  addSub: { fontSize: font.base, color: colors.muted, marginTop: 2 },

  modalRoot: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#fff", padding: spacing.lg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: "90%" },
  modalTitle: { fontSize: font.xxl, fontWeight: "800", color: colors.brand, marginBottom: spacing.md },
  formLabel: { fontSize: font.md, fontWeight: "700", marginTop: spacing.md, color: colors.onSurface },
  formInput: { marginTop: 4, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontSize: font.md, color: colors.onSurface },
  cropRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: 4 },
  cropChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: "#E5E7EB" },
  cropChipOn: { backgroundColor: colors.brand },
  cropChipText: { fontWeight: "700", color: colors.onSurface },
  modalBtn: { flex: 1, alignItems: "center", padding: spacing.md, borderRadius: radius.pill },
});
