import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, radius, font } from "@/src/theme";
import { store } from "@/src/api";

export default function Conversations() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const user = await store.getUser();
      if (!user) return setLoading(false);
      try {
        const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/conversations/${user.id}`);
        if (res.ok) { const j = await res.json(); setItems(j.items || []); }
      } catch {}
      setLoading(false);
    })();
  }, []);

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} testID="back-btn"><Ionicons name="arrow-back" size={26} color="#fff" /></Pressable>
        <Text style={styles.title}>AI Conversations</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        {loading ? (
          <ActivityIndicator color={colors.brand} size="large" style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={64} color={colors.brand} />
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptyBody}>Tap the yellow mic button and ask any farming question. Your conversation history will appear here.</Text>
            <Pressable style={styles.btn} onPress={() => router.replace("/(tabs)/talk")} testID="start-chat">
              <Ionicons name="mic" size={18} color="#fff" />
              <Text style={styles.btnText}>Start Chat</Text>
            </Pressable>
          </View>
        ) : (
          items.map((it: any, i: number) => (
            <View key={i} style={styles.card}>
              <Text style={styles.date}>{new Date(it.created_at).toLocaleDateString()}</Text>
              <Text style={styles.q}>Farmer: {it.message}</Text>
              <Text style={styles.a}>AI: {it.reply}</Text>
            </View>
          ))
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
  empty: { alignItems: "center", padding: spacing.xxl },
  emptyTitle: { fontSize: font.xxl, fontWeight: "800", color: colors.brand, marginTop: spacing.md },
  emptyBody: { fontSize: font.md, color: colors.muted, textAlign: "center", marginTop: spacing.sm, lineHeight: 22 },
  btn: { marginTop: spacing.lg, backgroundColor: colors.brand, flexDirection: "row", paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.pill, gap: 6 },
  btnText: { color: "#fff", fontWeight: "800" },
  card: { backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  date: { fontSize: font.sm, color: colors.muted, fontWeight: "600" },
  q: { fontSize: font.md, color: colors.onSurface, marginTop: spacing.xs, fontWeight: "600" },
  a: { fontSize: font.md, color: colors.brand, marginTop: spacing.xs },
});
