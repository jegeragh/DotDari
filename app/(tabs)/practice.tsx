import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ActionButton, AppScreen, BrandLine, C, Card, Eyebrow, PageTitle, SectionHeader, textStyles } from "@/components/dari/ui";
import { GameSession } from "@/components/dari/game-session";
import { GAME_MODES, modeReadiness } from "@/lib/dari/games";
import { useDariStore } from "@/lib/dari/storage";
import type { GameMode } from "@/lib/dari/types";

const icons: Record<GameMode, keyof typeof Ionicons.glyphMap> = {
  flashcards: "albums-outline",
  "pair-match": "git-compare-outline",
  "four-choices": "radio-button-on-outline",
  "recall-type": "create-outline",
  "hear-it": "volume-high-outline",
  "letter-tiles": "grid-outline",
  "odd-one-out": "contrast-outline",
  "scene-cue": "chatbubbles-outline",
  "memory-grid": "eye-outline",
  "speed-ladder": "timer-outline",
  "response-choice": "chatbubble-ellipses-outline",
};

export default function PracticeScreen() {
  const { data } = useDariStore();
  const [activeMode, setActiveMode] = useState<GameMode | null>(null);
  const total = data.words.length;

  return (
    <AppScreen>
      <BrandLine subtitle="play with what you know" />
      <PageTitle title="Eleven ways to remember." subtitle="Every fresh round comes from the words and conversations you add. Choose a way that feels right." />
      {total === 0 ? <Card style={styles.emptyBanner}><View style={styles.emptyMark}><Ionicons name="sparkles-outline" size={20} color={C.green} /></View><View style={{ flex: 1 }}><Text style={styles.emptyTitle}>First, bring in a few words.</Text><Text style={[textStyles.muted, { marginTop: 3 }]}>Your games open up as your bank grows. We never fill it with words you haven’t chosen.</Text></View></Card> : <View style={styles.bankRibbon}><Ionicons name="book-outline" size={15} color={C.green} /><Text style={styles.bankRibbonText}>{total} words in your bank · questions will change each round</Text></View>}
      <SectionHeader title="Pick a small game" trailing={<Text style={styles.modeCount}>11 MODES</Text>} />
      <View style={{ gap: 10 }}>
        {GAME_MODES.map((mode, index) => {
          const readiness = modeReadiness(mode.id, data.words, data.conversationPrompts.length);
          const available = readiness.ready;
          return <Pressable key={mode.id} disabled={!available} onPress={() => setActiveMode(mode.id)} style={({ pressed }) => [styles.modeCard, available && pressed && { opacity: 0.82, transform: [{ scale: 0.992 }] }, !available && styles.modeLocked]}>
            <View style={[styles.modeIcon, available && styles.modeIconActive]}><Ionicons name={icons[mode.id]} size={20} color={available ? C.green : C.muted} /></View>
            <View style={{ flex: 1 }}><View style={styles.modeTitleRow}><Text style={styles.modeName}>{mode.name}</Text><Text style={styles.modeNumber}>{String(index + 1).padStart(2, "0")}</Text></View><Text style={styles.modeDetail}>{mode.detail}</Text></View>
            <View style={styles.modeEnd}>{available ? <Ionicons name="arrow-forward" size={18} color={C.green} /> : <Text style={styles.requirement}>{readiness.reason}</Text>}</View>
          </Pressable>;
        })}
      </View>
      <View style={styles.directionNote}><View style={styles.directionDots}><View style={styles.dotOne} /><View style={styles.dotTwo} /></View><View style={{ flex: 1 }}><Text style={styles.directionTitle}>The direction shifts.</Text><Text style={styles.directionBody}>Move between English → Dari and Dari → English. Franco Dari letter tiles keep the prompt in Dari.</Text></View></View>
      {activeMode ? <GameSession key={activeMode} mode={activeMode} words={data.words} conversationPrompts={data.conversationPrompts} onClose={() => setActiveMode(null)} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  emptyBanner: { flexDirection: "row", alignItems: "flex-start", gap: 12, backgroundColor: C.mint, borderColor: C.mint, padding: 14, marginBottom: 3 },
  emptyMark: { width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  emptyTitle: { color: C.ink, fontSize: 14, fontWeight: "700" },
  bankRibbon: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: C.mint, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 10 },
  bankRibbonText: { color: C.green, fontSize: 11, fontWeight: "600" },
  modeCount: { color: C.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  modeCard: { minHeight: 89, backgroundColor: C.white, borderRadius: 17, borderWidth: 1, borderColor: C.line, padding: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  modeLocked: { opacity: 0.64 },
  modeIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: C.pale, alignItems: "center", justifyContent: "center" },
  modeIconActive: { backgroundColor: C.mint },
  modeTitleRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  modeName: { color: C.ink, fontSize: 14, fontWeight: "700" },
  modeNumber: { color: C.muted, fontSize: 9, fontWeight: "700", letterSpacing: 1 },
  modeDetail: { color: C.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  modeEnd: { alignItems: "flex-end", justifyContent: "center", maxWidth: 80 },
  requirement: { color: C.muted, fontSize: 9, textAlign: "right", lineHeight: 12 },
  directionNote: { marginTop: 24, padding: 14, borderRadius: 17, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, flexDirection: "row", alignItems: "center", gap: 12 },
  directionDots: { width: 37, height: 37, borderRadius: 13, backgroundColor: C.mint, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  dotOne: { width: 8, height: 8, borderRadius: 5, backgroundColor: C.green, marginTop: -4 },
  dotTwo: { width: 6, height: 6, borderRadius: 4, backgroundColor: C.lime, marginTop: 4 },
  directionTitle: { color: C.ink, fontWeight: "700", fontSize: 12 },
  directionBody: { color: C.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
});
