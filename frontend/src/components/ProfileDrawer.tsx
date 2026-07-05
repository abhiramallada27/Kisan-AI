import { View, Text, StyleSheet, Modal, Pressable, ScrollView } from "react-native";
import { Image } from "expo-image";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors, spacing, radius, font, shadow, images } from "@/src/theme";
import { store } from "@/src/api";

type MenuKey = "profile" | "lands" | "history" | "conversations" | "reports" | "soil" | "language" | "settings" | "help" | "about" | "logout";

const ITEMS: { key: MenuKey; icon: string; iconKind?: string; label: string; sub?: string }[] = [
  { key: "profile", icon: "person-outline", label: "My Profile" },
  { key: "lands", icon: "terrain", iconKind: "mci", label: "My Lands" },
  { key: "history", icon: "time-outline", label: "History" },
  { key: "conversations", icon: "chatbubbles-outline", label: "AI Conversations" },
  { key: "reports", icon: "document-text-outline", label: "Saved Reports" },
  { key: "soil", icon: "flask-outline", label: "Soil Health Records" },
  { key: "language", icon: "language-outline", label: "Language", sub: "English" },
  { key: "settings", icon: "settings-outline", label: "Settings" },
  { key: "help", icon: "help-circle-outline", label: "Help & Support" },
  { key: "about", icon: "information-circle-outline", label: "About Kisan AI" },
];

export default function ProfileDrawer({ visible, onClose, user }: { visible: boolean; onClose: () => void; user: any }) {
  const router = useRouter();
  const [langSub, langLabel] = ["English", "English"];

  const handleTap = async (key: MenuKey) => {
    onClose();
    setTimeout(() => {
      if (key === "profile") router.push("/menu/profile");
      else if (key === "lands") router.push("/lands");
      else if (key === "history") router.push("/menu/history");
      else if (key === "conversations") router.push("/menu/conversations");
      else if (key === "reports") router.push("/menu/reports");
      else if (key === "soil") router.push("/menu/soil");
      else if (key === "language") router.push("/onboarding/language");
      else if (key === "settings") router.push("/menu/settings");
      else if (key === "help") router.push("/menu/help");
      else if (key === "about") router.push("/menu/about");
    }, 200);
  };

  const logout = async () => {
    await store.clearUser();
    onClose();
    setTimeout(() => router.replace("/onboarding/language"), 200);
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panel} onPress={(e) => e.stopPropagation()}>
          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <Image source={{ uri: images.farmerAvatar }} style={styles.avatar} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{user?.name || "Farmer"}</Text>
              <Text style={styles.phone}>{user?.phone ? `+91 ${user.phone}` : "Add phone in profile"}</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color="#fff" />
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {ITEMS.map((it) => (
              <Pressable
                key={it.key}
                testID={`menu-${it.key}`}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceTertiary }]}
                onPress={() => handleTap(it.key)}
              >
                {it.iconKind === "mci" ? (
                  <MaterialCommunityIcons name={it.icon as any} size={22} color={colors.brand} />
                ) : (
                  <Ionicons name={it.icon as any} size={22} color={colors.brand} />
                )}
                <Text style={styles.rowText}>{it.label}</Text>
                {it.sub && <Text style={styles.rowSub}>{it.sub}</Text>}
                <Ionicons name="chevron-forward" size={20} color={colors.muted} />
              </Pressable>
            ))}

            <Pressable
              testID="menu-logout"
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: "#FEE2E2" }]}
              onPress={logout}
            >
              <Ionicons name="log-out-outline" size={22} color={colors.error} />
              <Text style={[styles.rowText, { color: colors.error }]}>Logout</Text>
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-start", alignItems: "flex-end" },
  panel: { width: "82%", height: "100%", backgroundColor: "#fff", paddingBottom: spacing.xxl, ...shadow.strong },
  profileHeader: {
    backgroundColor: colors.brand,
    padding: spacing.xl,
    paddingTop: spacing.xxxl + spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  avatar: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: "#fff" },
  name: { color: "#fff", fontSize: font.xl, fontWeight: "800" },
  phone: { color: "#C8E6C9", fontSize: font.md, marginTop: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowText: { flex: 1, fontSize: font.lg, color: colors.onSurface, fontWeight: "600" },
  rowSub: { fontSize: font.md, color: colors.brand, marginRight: spacing.sm, fontWeight: "600" },
});
