import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { View, Text, Pressable, StyleSheet } from "react-native";

import { ActionButton, AppScreen, BrandLine, C, Card, DotMark, Eyebrow, InlineNotice, PageTitle, SectionHeader, SmallAction, textStyles } from "@/components/dari/ui";
import { useDariStore } from "@/lib/dari/storage";

export default function TodayScreen() {
  const router = useRouter();
  const { data, ready } = useDariStore();
  const total = data.words.length;
  const accuracy = data.totalAnswers ? Math.round((data.totalCorrect / data.totalAnswers) * 100) : 0;

  return (
    <AppScreen>
      <BrandLine subtitle="a little Dari, each day" />
      {total === 0 ? (
        <>
          <View style={styles.heroBlank}>
            <View style={styles.markOrb}><DotMark size={48} /></View>
            <Eyebrow style={{ marginTop: 24 }}>YOUR WORDS, YOUR WAY</Eyebrow>
            <Text style={styles.heroTitle}>Let your words lead.</Text>
            <Text style={styles.heroBody}>Start with Dari you already know. Add a few words or bring in your first word sheet—Dot Dari will make fresh practice from there.</Text>
          </View>
          <ActionButton label="Open your word bank" icon="arrow-forward" onPress={() => router.push("/(tabs)/words")} />
          <SmallAction label="Try a manual word entry" icon="create-outline" onPress={() => router.push("/(tabs)/words")} />
          <InlineNotice>
            <View style={{ flexDirection: "row", gap: 9, alignItems: "flex-start" }}>
              <Ionicons name="lock-closed-outline" size={16} color={C.green} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}><Text style={styles.noticeTitle}>A private little notebook</Text><Text style={textStyles.muted}>Your list starts empty and stays on this phone. Nothing gets added until you choose it.</Text></View>
            </View>
          </InlineNotice>
          <View style={styles.bottomNote}><Text style={styles.bottomNoteText}>No starter words · No surprises</Text><View style={styles.twoDots}><View style={styles.footerDot} /><View style={styles.footerDotSmall} /></View></View>
        </>
      ) : (
        <>
          <PageTitle title="Your Dari, in motion." subtitle="Each round is made from words already in your bank." />
          <Card style={styles.summaryCard}>
            <View style={styles.summaryHeader}><View><Eyebrow>YOUR BANK</Eyebrow><Text style={styles.bigCount}>{total}</Text><Text style={styles.muted}>words you know</Text></View><View style={styles.summaryDot}><DotMark size={36} /></View></View>
            <View style={styles.metricRow}><Metric value={`${data.streak}`} label="day streak" icon="flame-outline" /><View style={styles.metricDivider} /><Metric value={`${accuracy}%`} label="remembered" icon="checkmark-circle-outline" /><View style={styles.metricDivider} /><Metric value={`${data.sessions}`} label="sessions" icon="sparkles-outline" /></View>
          </Card>
          <SectionHeader title="A small practice for today" />
          <Card style={styles.todayCard} onPress={() => router.push("/(tabs)/practice")}>
            <View style={{ flex: 1 }}><Eyebrow>A FRESH MIX</Eyebrow><Text style={styles.cardTitle}>Meet your words again.</Text><Text style={styles.muted}>Matching, recall, listening, and more.</Text></View>
            <View style={styles.goCircle}><Ionicons name="arrow-forward" size={19} color={C.white} /></View>
          </Card>
          <ActionButton label="Choose a way to practice" onPress={() => router.push("/(tabs)/practice")} icon="play" style={{ marginTop: 16 }} />
          <SectionHeader title="Your word bank" trailing={<Text style={styles.linkText}>{total} saved</Text>} />
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {data.words.slice(0, 3).map((word, index) => <View key={word.id} style={[styles.previewWord, index > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}><View style={{ flex: 1 }}><Text style={styles.previewDari}>{word.dari}</Text><Text style={styles.muted}>{word.english}</Text></View><Text style={styles.categoryTiny}>{word.category}</Text></View>)}
          </Card>
          <SmallAction label="Open the word bank" icon="book-outline" onPress={() => router.push("/(tabs)/words")} />
          <InlineNotice><Text style={textStyles.muted}>Your vocabulary and practice history stay on this device. Export your bank to CSV whenever you like.</Text></InlineNotice>
        </>
      )}
    </AppScreen>
  );
}

function Metric({ value, label, icon }: { value: string; label: string; icon: keyof typeof Ionicons.glyphMap }) {
  return <View style={{ flex: 1, alignItems: "center", gap: 3 }}><Ionicons name={icon} size={15} color={C.green} /><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  heroBlank: { alignItems: "center", marginTop: 52, marginBottom: 34, paddingHorizontal: 8 },
  markOrb: { width: 112, height: 112, borderRadius: 56, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" },
  heroTitle: { fontFamily: "serif", fontSize: 36, lineHeight: 43, color: C.ink, textAlign: "center", marginTop: 10, letterSpacing: -0.8 },
  heroBody: { color: C.muted, fontSize: 15, lineHeight: 23, textAlign: "center", marginTop: 10, maxWidth: 310 },
  noticeTitle: { fontSize: 13, fontWeight: "700", color: C.green, marginBottom: 3 },
  bottomNote: { alignItems: "center", marginTop: 36, flexDirection: "row", justifyContent: "center", gap: 10 },
  bottomNoteText: { fontSize: 11, color: C.muted, letterSpacing: 0.2 },
  twoDots: { flexDirection: "row", alignItems: "center", gap: 3 },
  footerDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.green, marginTop: -3 },
  footerDotSmall: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.lime, marginTop: 3 },
  summaryCard: { marginTop: 0, padding: 20 },
  summaryHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bigCount: { fontFamily: "serif", fontSize: 48, lineHeight: 54, marginTop: 4, color: C.ink },
  muted: { color: C.muted, fontSize: 13, lineHeight: 19 },
  summaryDot: { width: 70, height: 70, borderRadius: 35, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" },
  metricRow: { flexDirection: "row", alignItems: "center", marginTop: 20, paddingTop: 16, borderTopColor: C.line, borderTopWidth: 1 },
  metricDivider: { height: 32, width: 1, backgroundColor: C.line },
  metricValue: { fontSize: 14, fontWeight: "700", color: C.ink, marginTop: 3 },
  metricLabel: { fontSize: 10, color: C.muted, textAlign: "center" },
  todayCard: { flexDirection: "row", gap: 15, alignItems: "center", minHeight: 124 },
  cardTitle: { fontFamily: "serif", fontSize: 22, lineHeight: 27, color: C.ink, marginTop: 9, marginBottom: 4 },
  goCircle: { width: 43, height: 43, borderRadius: 22, backgroundColor: C.green, alignItems: "center", justifyContent: "center" },
  linkText: { color: C.green, fontSize: 12, fontWeight: "700" },
  previewWord: { flexDirection: "row", alignItems: "center", paddingVertical: 13, paddingHorizontal: 16 },
  previewDari: { fontFamily: "serif", fontSize: 17, color: C.ink, marginBottom: 1 },
  categoryTiny: { color: C.muted, fontSize: 10, backgroundColor: C.pale, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
});
