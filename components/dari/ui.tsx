import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";

export const C = {
  paper: "#F7F7F2",
  white: "#FFFFFF",
  ink: "#20231F",
  muted: "#72766F",
  line: "#E7E8E0",
  green: "#355A48",
  mint: "#E6F0E8",
  lime: "#D9EA77",
  pale: "#EFF1EA",
  peach: "#F4E8DB",
  red: "#9D4B3F",
};

export function AppScreen({ children, scroll = true, contentStyle }: { children: ReactNode; scroll?: boolean; contentStyle?: ViewStyle }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scroll, { paddingTop: Math.max(insets.top, 10) + 12, paddingBottom: Math.max(insets.bottom, 12) + 28 }, contentStyle]}
        >{children}</ScrollView>
      ) : <View style={[styles.fill, { paddingTop: Math.max(insets.top, 10) + 12 }, contentStyle]}>{children}</View>}
    </View>
  );
}

export function DotMark({ size = 28, inverse = false }: { size?: number; inverse?: boolean }) {
  const dot = size * 0.31;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: size * 0.1 }} accessibilityLabel="Dot Dari two-dot mark">
      <View style={{ width: dot, height: dot, borderRadius: dot, backgroundColor: inverse ? C.lime : C.green, marginTop: -size * 0.18 }} />
      <View style={{ width: dot * 0.74, height: dot * 0.74, borderRadius: dot, backgroundColor: inverse ? C.white : C.lime, marginTop: size * 0.16 }} />
    </View>
  );
}

export function BrandLine({ subtitle }: { subtitle?: string }) {
  return (
    <View style={styles.brandLine}>
      <View style={styles.brandLockup}><DotMark size={26} /><Text style={styles.brandName}>dot dari</Text></View>
      {subtitle ? <Text style={styles.brandSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Eyebrow({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return <Text style={[styles.eyebrow, style]}>{children}</Text>;
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return <View style={{ marginTop: 26, marginBottom: 24 }}><Text style={styles.pageTitle}>{title}</Text>{subtitle ? <Text style={styles.pageSubtitle}>{subtitle}</Text> : null}</View>;
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const Component = onPress ? Pressable : View;
  return <Component onPress={onPress} style={[styles.card, style]}>{children}</Component>;
}

export function ActionButton({ label, icon, onPress, secondary = false, disabled = false, loading = false, style }: {
  label: string; icon?: keyof typeof Ionicons.glyphMap; onPress: () => void; secondary?: boolean; disabled?: boolean; loading?: boolean; style?: ViewStyle;
}) {
  return (
    <Pressable disabled={disabled || loading} onPress={onPress} style={({ pressed }) => [
      secondary ? styles.secondaryButton : styles.primaryButton,
      disabled && styles.disabled,
      pressed && !disabled && { opacity: 0.84, transform: [{ scale: 0.99 }] },
      style,
    ]}>
      {loading ? <ActivityIndicator color={secondary ? C.green : C.white} size="small" /> : null}
      {icon && !loading ? <Ionicons name={icon} size={18} color={secondary ? C.green : C.white} /> : null}
      <Text style={[styles.buttonText, secondary && { color: C.green }]}>{label}</Text>
    </Pressable>
  );
}

export function SmallAction({ label, icon, onPress, disabled = false }: { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void; disabled?: boolean }) {
  return <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.smallAction, pressed && { opacity: 0.74 }, disabled && { opacity: 0.42 }]}>
    <Ionicons name={icon} size={17} color={C.green} /><Text style={styles.smallActionText}>{label}</Text>
  </Pressable>;
}

export function SectionHeader({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{title}</Text>{trailing}</View>;
}

export function Pill({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  return <Pressable disabled={!onPress} onPress={onPress} style={[styles.pill, active && styles.pillActive]}>
    {icon ? <Ionicons name={icon} size={14} color={active ? C.white : C.muted} /> : null}
    <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
  </Pressable>;
}

export function HorizontalPills({ children, style, ...props }: ScrollViewProps & { children: ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.pillRow, style as ViewStyle]} {...props}>{children}</ScrollView>;
}

export function IconButton({ icon, onPress, accessibilityLabel, tone = "light" }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; accessibilityLabel: string; tone?: "light" | "green" }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={[styles.iconButton, tone === "green" && { backgroundColor: C.green }]}>
    <Ionicons name={icon} size={19} color={tone === "green" ? C.white : C.ink} />
  </Pressable>;
}

export function Divider({ style }: { style?: ViewStyle }) { return <View style={[{ height: 1, backgroundColor: C.line }, style]} />; }

export function InlineNotice({ children, tone = "mint" }: { children: ReactNode; tone?: "mint" | "peach" }) {
  return <View style={[styles.notice, { backgroundColor: tone === "mint" ? C.mint : C.peach }]}>{children}</View>;
}

export function ModalSurface({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.modalSurface, { paddingTop: Math.max(insets.top, 12) + 6, paddingBottom: Math.max(insets.bottom, 12) + 12 }]}>{children}</View>;
}

export const textStyles = StyleSheet.create({
  body: { color: C.ink, fontSize: 15, lineHeight: 22 },
  muted: { color: C.muted, fontSize: 13, lineHeight: 19 },
  serif: { color: C.ink, fontFamily: "serif" },
});

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  fill: { flex: 1, paddingHorizontal: 24 },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },
  brandLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandLockup: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandName: { color: C.ink, fontSize: 16, letterSpacing: 0.2, fontWeight: "600" },
  brandSubtitle: { color: C.muted, fontSize: 12 },
  eyebrow: { color: C.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.35, textTransform: "uppercase" },
  pageTitle: { color: C.ink, fontSize: 34, lineHeight: 39, letterSpacing: -1, fontFamily: "serif", fontWeight: "500" },
  pageSubtitle: { color: C.muted, fontSize: 14, lineHeight: 21, marginTop: 8, maxWidth: 310 },
  card: { backgroundColor: C.white, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 18 },
  primaryButton: { minHeight: 54, borderRadius: 16, backgroundColor: C.green, flexDirection: "row", gap: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  secondaryButton: { minHeight: 52, borderRadius: 16, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  buttonText: { color: C.white, fontWeight: "700", fontSize: 15, letterSpacing: 0.1 },
  disabled: { opacity: 0.45 },
  smallAction: { flexDirection: "row", gap: 7, alignItems: "center", alignSelf: "flex-start", paddingVertical: 8, paddingRight: 8 },
  smallActionText: { color: C.green, fontWeight: "700", fontSize: 13 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 24, marginBottom: 12 },
  sectionTitle: { color: C.ink, fontSize: 17, fontWeight: "700", letterSpacing: -0.2 },
  pillRow: { gap: 8, paddingVertical: 2 },
  pill: { backgroundColor: C.white, borderColor: C.line, borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, height: 34, flexDirection: "row", gap: 5, alignItems: "center", justifyContent: "center" },
  pillActive: { backgroundColor: C.green, borderColor: C.green },
  pillText: { color: C.muted, fontSize: 12, fontWeight: "600" },
  pillTextActive: { color: C.white },
  iconButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.white, borderColor: C.line, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  notice: { padding: 13, borderRadius: 14, marginTop: 12 },
  modalSurface: { flex: 1, backgroundColor: C.paper, paddingHorizontal: 22 },
});
