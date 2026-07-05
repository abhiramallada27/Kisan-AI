import { useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { store } from "@/src/api";
import { colors } from "@/src/theme";

export default function Index() {
  const router = useRouter();
  useEffect(() => {
    (async () => {
      const onboarded = await store.isOnboarded();
      const user = await store.getUser();
      if (onboarded && user) router.replace("/(tabs)/home");
      else router.replace("/onboarding/language");
    })();
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color={colors.brand} size="large" />
    </View>
  );
}
