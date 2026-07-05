import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, radius, font } from "@/src/theme";

export default function GenericStub({ title, description, icon }: any) {
  const router = useRouter();
  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} testID="back-btn"><Ionicons name="arrow-back" size={26} color="#fff" /></Pressable>
        <Text style={styles.title}>{title}</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.emptyBox}>
          <Ionicons name={icon || "sparkles-outline"} size={64} color={colors.brand} />
          <Text style={styles.emptyTitle}>{title}</Text>
          <Text style={styles.emptyBody}>{description}</Text>
          <Pressable style={styles.btn} onPress={() => router.back()}>
            <Text style={styles.btnText}>Go Back</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.brand, padding: spacing.md },
  title: { color: "#fff", fontSize: font.xl, fontWeight: "800" },
  scroll: { padding: spacing.lg, paddingBottom: 80 },
  emptyBox: { alignItems: "center", padding: spacing.xxl, backgroundColor: "#fff", borderRadius: radius.lg, marginTop: spacing.lg },
  emptyTitle: { fontSize: font.xxl, fontWeight: "800", color: colors.brand, marginTop: spacing.md, textAlign: "center" },
  emptyBody: { fontSize: font.md, color: colors.muted, textAlign: "center", marginTop: spacing.sm, lineHeight: 22 },
  btn: { marginTop: spacing.xl, backgroundColor: colors.brand, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.pill },
  btnText: { color: "#fff", fontWeight: "800", fontSize: font.md },
});
