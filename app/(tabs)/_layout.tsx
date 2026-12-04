import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { C } from "@/components/dari/ui";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 10 : Math.max(insets.bottom, 7);
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: C.green as string,
      tabBarInactiveTintColor: C.muted as string,
      tabBarLabelStyle: { fontSize: 10, fontWeight: "600", marginBottom: 3 },
      tabBarStyle: { height: 55 + bottomPadding, paddingTop: 7, paddingBottom: bottomPadding, backgroundColor: C.paper, borderTopColor: C.line, borderTopWidth: 1, elevation: 0 },
      sceneStyle: { backgroundColor: C.paper as string },
    }}>
      <Tabs.Screen name="index" options={{ title: "Today", tabBarIcon: ({ color, size }) => <Ionicons name="sunny-outline" color={color as string} size={size} /> }} />
      <Tabs.Screen name="practice" options={{ title: "Play", tabBarIcon: ({ color, size }) => <Ionicons name="sparkles-outline" color={color as string} size={size} /> }} />
      <Tabs.Screen name="words" options={{ title: "Words", tabBarIcon: ({ color, size }) => <Ionicons name="book-outline" color={color as string} size={size} /> }} />
      <Tabs.Screen name="progress" options={{ title: "Progress", tabBarIcon: ({ color, size }) => <Ionicons name="leaf-outline" color={color as string} size={size} /> }} />
    </Tabs>
  );
}
