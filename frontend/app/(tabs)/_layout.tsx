import { Tabs } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { View, StyleSheet, Text, Pressable, Platform } from "react-native";
import { colors, shadow } from "@/src/theme";

function TabIcon({ name, focused, kind }: any) {
  const color = focused ? colors.brand : colors.muted;
  const IconComp = kind === "mci" ? MaterialCommunityIcons : Ionicons;
  return <IconComp name={name} size={24} color={color} />;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600", marginTop: 2 },
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => <TabIcon name={focused ? "home" : "home-outline"} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="prices"
        options={{
          title: "Prices",
          tabBarIcon: ({ focused }) => <TabIcon name={focused ? "trending-up" : "trending-up-outline"} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="talk"
        options={{
          title: "",
          tabBarIcon: ({ focused }) => (
            <View style={styles.talkPill} testID="tab-talk">
              <Ionicons name="mic" size={28} color={colors.onBrandSecondary} />
              <Text style={styles.talkText}>TALK AI</Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="weather"
        options={{
          title: "Weather",
          tabBarIcon: ({ focused }) => <TabIcon name={focused ? "partly-sunny" : "partly-sunny-outline"} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="schemes"
        options={{
          title: "Schemes",
          tabBarIcon: ({ focused }) => <TabIcon name={focused ? "document-text" : "document-text-outline"} focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: Platform.OS === "ios" ? 88 : 68,
    paddingBottom: Platform.OS === "ios" ? 26 : 8,
    paddingTop: 6,
  },
  talkPill: {
    position: "absolute",
    top: -24,
    width: 72,
    height: 72,
    borderRadius: 999,
    backgroundColor: colors.brandSecondary,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.strong,
    borderWidth: 4,
    borderColor: "#FFFFFF",
  },
  talkText: { fontSize: 9, fontWeight: "800", color: colors.onBrandSecondary, marginTop: -2 },
});
