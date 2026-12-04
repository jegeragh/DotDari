import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ActionButton, AppScreen, BrandLine, C, Card, Eyebrow, PageTitle, Pill, SectionHeader, textStyles } from "@/components/dari/ui";
import { useDariStore } from "@/lib/dari/storage";

export default function ProgressScreen() {
  const { data, setSpeechEnabled, setSpeechLocale } = useDariStore();
  const accuracy = data.totalAnswers > 0 ? Math.round((data.totalCorrect / data.totalAnswers) * 100) : 0;
  const practiced = data.words.filter((word) => word.attempts > 0).length;
  const bestWords = [...data.words].filter((word) => word.attempts > 0).sort((a, b) => (b.correct / b.attempts) - (a.correct / a.attempts)).slice(0, 3);

  return <AppScreen>
    <BrandLine subtitle="small signs of steady learning" />
    <PageTitle title="Your progress." subtitle="Quiet proof that your own words are becoming familiar." />
    <View style={styles.statGrid}>
      <StatCard icon="flame-outline" value={`${data.streak}`} label="day streak" caption={data.streak === 1 ? "day" : "days"} />
      <StatCard icon="checkmark-circle-outline" value={`${accuracy}%`} label="recall rate" caption={`${data.totalAnswers} answers`} />
      <StatCard icon="sparkles-outline" value={`${data.sessions}`} label="practice rounds" caption="on this phone" />
      <StatCard icon="book-outline" value={`${practiced}/${data.words.length}`} label="words met" caption="from your bank" />
    </View>
    {data.words.length ? <>
      <SectionHeader title="Words coming back" />
      {bestWords.length ? <Card style={{ padding: 0, overflow: "hidden" }}>{bestWords.map((word, index) => <View key={word.id} style={[styles.wordRow, index > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}><View style={{ flex: 1 }}><Text style={styles.wordDari}>{word.dari}</Text><Text style={styles.wordEnglish}>{word.english}</Text></View><Text style={styles.wordScore}>{word.correct}/{word.attempts}</Text></View>)}</Card> : <Card><Text style={styles.emptyProgress}>Your first answers will appear here.</Text><Text style={textStyles.muted}>Try a quick recall round when you’re ready.</Text></Card>}
    </> : <Card style={styles.emptyCard}><View style={styles.emptyIcon}><Ionicons name="leaf-outline" size={21} color={C.green} /></View><Text style={styles.emptyTitle}>Progress begins with a word.</Text><Text style={[textStyles.muted, { marginTop: 5 }]}>Your learning history stays empty until you add vocabulary and try a game.</Text></Card>}
    <SectionHeader title="Pronunciation" />
    <Card style={styles.voiceCard}>
      <View style={styles.voiceHead}><View style={{ flex: 1 }}><Text style={styles.voiceTitle}>Synthetic word audio</Text><Text style={[textStyles.muted, { marginTop: 3 }]}>Optional phone voice · uses your own saved words</Text></View><Pressable onPress={() => setSpeechEnabled(!data.speechEnabled)} accessibilityRole="switch" accessibilityState={{ checked: data.speechEnabled }} style={[styles.switch, data.speechEnabled && styles.switchOn]}><View style={[styles.switchThumb, data.speechEnabled && styles.switchThumbOn]} /></Pressable></View>
      {data.speechEnabled ? <><View style={styles.voiceDivider} /><Text style={styles.voicePrompt}>Prefer a Herati-style Dari voice if your phone has one installed:</Text><View style={styles.voicePills}><Pill label="Dari · prs-AF" active={data.speechLocale === "prs-AF"} onPress={() => setSpeechLocale("prs-AF")} /><Pill label="Afghan Persian · fa-AF" active={data.speechLocale === "fa-AF"} onPress={() => setSpeechLocale("fa-AF")} /></View><Text style={styles.voiceFootnote}>Voice availability and accent depend on the Android text-to-speech voices installed on this phone. No word is sent to a speech service.</Text></> : <Text style={[textStyles.muted, { marginTop: 12 }]}>Audio is paused. Turn it on when you want to listen.</Text>}
    </Card>
    <View style={styles.localFoot}><Ionicons name="phone-portrait-outline" size={16} color={C.green} /><Text style={styles.localFootText}>Your vocabulary and progress are stored on this device. Export the word bank as CSV from Words.</Text></View>
  </AppScreen>;
}

function StatCard({ icon, value, label, caption }: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string; caption: string }) {
  return <Card style={styles.statCard}><View style={styles.statIcon}><Ionicons name={icon} size={17} color={C.green} /></View><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text><Text style={styles.statCaption}>{caption}</Text></Card>;
}

const styles = StyleSheet.create({
  statGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 10 },
  statCard: { width: "48%", minHeight: 137, padding: 14 },
  statIcon: { width: 31, height: 31, borderRadius: 11, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" },
  statValue: { fontFamily: "serif", color: C.ink, fontSize: 30, marginTop: 10, lineHeight: 34 },
  statLabel: { color: C.ink, fontSize: 12, fontWeight: "700", marginTop: 1 },
  statCaption: { color: C.muted, fontSize: 10, marginTop: 2 },
  emptyCard: { marginTop: 3, padding: 18 },
  emptyIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" },
  emptyTitle: { color: C.ink, fontFamily: "serif", fontSize: 22, marginTop: 11 },
  emptyProgress: { color: C.ink, fontWeight: "700", fontSize: 14, marginBottom: 4 },
  wordRow: { minHeight: 66, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  wordDari: { color: C.ink, fontFamily: "serif", fontSize: 17 },
  wordEnglish: { color: C.muted, fontSize: 12, marginTop: 2 },
  wordScore: { color: C.green, fontSize: 12, fontWeight: "700", backgroundColor: C.mint, borderRadius: 11, paddingHorizontal: 9, paddingVertical: 5 },
  voiceCard: { padding: 17 },
  voiceHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  voiceTitle: { color: C.ink, fontSize: 14, fontWeight: "700" },
  switch: { height: 26, width: 46, borderRadius: 14, padding: 3, justifyContent: "center", backgroundColor: "#D6D8D0" },
  switchOn: { backgroundColor: C.green },
  switchThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: C.white },
  switchThumbOn: { alignSelf: "flex-end" },
  voiceDivider: { height: 1, backgroundColor: C.line, marginVertical: 15 },
  voicePrompt: { color: C.ink, fontSize: 12, fontWeight: "600", marginBottom: 8 },
  voicePills: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  voiceFootnote: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 10 },
  localFoot: { marginTop: 20, flexDirection: "row", gap: 9, alignItems: "flex-start", paddingHorizontal: 3 },
  localFootText: { flex: 1, color: C.muted, fontSize: 11, lineHeight: 16 },
});
