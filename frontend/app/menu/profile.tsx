import { View, Text, StyleSheet, ScrollView, Pressable, TextInput } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, radius, font, shadow, images } from "@/src/theme";
import { store } from "@/src/api";

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");

  useEffect(() => {
    store.getUser().then((u) => {
      setUser(u);
      setName(u?.name || "");
      setPhone(u?.phone || "");
      setLocation(u?.location || "");
    });
  }, []);

  const save = async () => {
    const updated = { ...user, name, phone, location };
    await store.setUser(updated);
    setUser(updated);
    setEdit(false);
  };

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} testID="back-btn"><Ionicons name="arrow-back" size={26} color="#fff" /></Pressable>
        <Text style={styles.title}>My Profile</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.avatarWrap}>
          <Image source={{ uri: images.farmerAvatar }} style={styles.avatar} />
          <Pressable style={styles.cameraBtn}><Ionicons name="camera" size={16} color="#fff" /></Pressable>
        </View>

        {[
          { label: "Name", val: name, set: setName },
          { label: "Mobile Number", val: phone, set: setPhone },
          { label: "Village / Location", val: location, set: setLocation },
        ].map((f) => (
          <View key={f.label} style={styles.field}>
            <Text style={styles.fLabel}>{f.label}</Text>
            {edit ? (
              <TextInput value={f.val} onChangeText={f.set} style={styles.fInput} placeholderTextColor={colors.muted} />
            ) : (
              <Text style={styles.fVal}>{f.val || "—"}</Text>
            )}
          </View>
        ))}

        <View style={styles.field}>
          <Text style={styles.fLabel}>Preferred Language</Text>
          <Text style={styles.fVal}>{user?.language === "te" ? "తెలుగు" : user?.language === "hi" ? "हिन्दी" : "English"}</Text>
        </View>

        {edit ? (
          <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.lg }}>
            <Pressable style={[styles.btn, { backgroundColor: "#E5E7EB" }]} onPress={() => setEdit(false)}>
              <Text style={{ fontWeight: "800" }}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.btn, { backgroundColor: colors.brand }]} onPress={save} testID="save-profile">
              <Text style={{ color: "#fff", fontWeight: "800" }}>Save Changes</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable style={[styles.btn, { backgroundColor: colors.brand, marginTop: spacing.lg }]} onPress={() => setEdit(true)} testID="edit-profile">
            <Ionicons name="pencil" size={16} color="#fff" />
            <Text style={{ color: "#fff", fontWeight: "800", marginLeft: 4 }}>Edit Profile</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.brand, padding: spacing.md },
  title: { color: "#fff", fontSize: font.xl, fontWeight: "800" },
  scroll: { padding: spacing.lg, paddingBottom: 80 },
  avatarWrap: { alignItems: "center", marginBottom: spacing.xl, position: "relative" },
  avatar: { width: 120, height: 120, borderRadius: 60, borderWidth: 3, borderColor: colors.brand },
  cameraBtn: { position: "absolute", right: "35%", bottom: 0, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#fff" },
  field: { backgroundColor: "#fff", padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  fLabel: { fontSize: font.sm, color: colors.muted, fontWeight: "600" },
  fVal: { fontSize: font.lg, color: colors.onSurface, fontWeight: "600", marginTop: 4 },
  fInput: { fontSize: font.lg, color: colors.onSurface, marginTop: 4, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 4 },
  btn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", padding: spacing.md, borderRadius: radius.pill },
});
