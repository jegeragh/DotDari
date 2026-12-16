import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { ActionButton, AppScreen, BrandLine, C, Card, Divider, Eyebrow, InlineNotice, PageTitle, Pill, SectionHeader, textStyles } from "@/components/dari/ui";
import { ConversationPromptModal, ImportWordsModal, WordEditorModal } from "@/components/dari/word-modals";
import { shareWordsCsv } from "@/lib/dari/export";
import { CATEGORIES, type ConversationPrompt, type Word, type WordCategory } from "@/lib/dari/types";
import { useDariStore } from "@/lib/dari/storage";

const filters = ["All", ...CATEGORIES] as const;
type CategoryFilter = (typeof filters)[number];

export default function WordsScreen() {
  const { data, addWords, addConversationPrompt, removeConversationPrompt, updateWord, removeWord } = useDariStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CategoryFilter>("All");
  const [editorVisible, setEditorVisible] = useState(false);
  const [importVisible, setImportVisible] = useState(false);
  const [editing, setEditing] = useState<Word | null>(null);
  const [removeTarget, setRemoveTarget] = useState<Word | null>(null);
  const [notice, setNotice] = useState("");
  const [exporting, setExporting] = useState(false);
  const [conversationVisible, setConversationVisible] = useState(false);
  const [removeConversationTarget, setRemoveConversationTarget] = useState<ConversationPrompt | null>(null);

  const openAdd = () => { setEditing(null); setEditorVisible(true); };
  const openEdit = (word: Word) => { setEditing(word); setEditorVisible(true); };
  const saveWord = (draft: { dari: string; english: string; category: WordCategory; persianScript?: string; notes?: string }) => {
    if (editing) { updateWord(editing.id, draft); setNotice("Your word has been updated."); }
    else { const added = addWords([draft]); setNotice(added.length ? "Your first word is in the bank." : "That pair is already in your bank."); }
    setEditorVisible(false); setEditing(null);
  };
  const importWords = (drafts: { dari: string; english: string; category: WordCategory; persianScript?: string; conjugationGroup?: string; formLabel?: string; notes?: string }[]) => {
    const added = addWords(drafts);
    setNotice(added.length ? `${added.length} ${added.length === 1 ? "word added" : "words added"} to your bank.` : "Those pairs are already in your bank.");
    return added.length;
  };
  async function exportCsv() {
    setExporting(true); setNotice("");
    try { await shareWordsCsv(data.words); setNotice("Your CSV export is ready."); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Could not export this file."); }
    finally { setExporting(false); }
  }

  const filtered = data.words.filter((word) => {
    const matchesText = !query.trim() || `${word.dari} ${word.persianScript ?? ""} ${word.english} ${word.category} ${word.formLabel ?? ""} ${word.notes ?? ""}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    return matchesText && (filter === "All" || word.category === filter);
  });
  const groups = filter === "All" ? CATEGORIES.map((category) => ({ category, words: filtered.filter((word) => word.category === category) })).filter((group) => group.words.length) : [{ category: filter, words: filtered }];

  return (
    <AppScreen>
      <BrandLine subtitle="your personal word bank" />
      <PageTitle title="Words you know." subtitle="Every lesson begins with your own Franco Dari and the meanings you use." />
      {notice ? <Pressable onPress={() => setNotice("")} style={styles.toast}><Ionicons name="checkmark-circle-outline" size={16} color={C.green} /><Text style={styles.toastText}>{notice}</Text></Pressable> : null}
      <Card style={styles.conversationCard}>
        <SectionHeader title="Conversation prompts" trailing={<Text style={styles.groupCount}>{data.conversationPrompts.length}</Text>} />
        <Text style={[textStyles.muted, { marginBottom: 11 }]}>Add your own Dari questions and four possible replies. Nothing is prefilled; the new game uses only what you write here.</Text>
        <ActionButton label="Add a Dari question" icon="add" onPress={() => setConversationVisible(true)} />
        {data.conversationPrompts.map((prompt) => <View key={prompt.id} style={styles.conversationRow}>
          <View style={{ flex: 1 }}><Text style={styles.dari}>{prompt.questionDari}</Text>{prompt.englishHint ? <Text style={styles.english}>{prompt.englishHint}</Text> : null}<Text style={styles.wordStats}>Fitting reply: {prompt.correctResponse}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Remove question" onPress={() => setRemoveConversationTarget(prompt)} style={styles.rowIcon}><Ionicons name="trash-outline" size={17} color={C.muted} /></Pressable>
        </View>)}
      </Card>
      {data.words.length === 0 ? (
        <>
          <Card style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Ionicons name="book-outline" size={23} color={C.green} /></View>
            <Eyebrow style={{ marginTop: 17 }}>A FRESH PAGE</Eyebrow>
            <Text style={styles.emptyTitle}>Your bank is open.</Text>
            <Text style={[textStyles.muted, { marginTop: 7 }]}>It starts empty on purpose. Import a sheet, paste Persian words for translation, or add a Dari word you already know.</Text>
            <ActionButton label="Import a sheet or paste words" icon="cloud-upload-outline" onPress={() => setImportVisible(true)} style={{ marginTop: 19 }} />
            <Pressable onPress={openAdd} style={styles.manualLink}><Ionicons name="create-outline" size={17} color={C.green} /><Text style={styles.manualLinkText}>Add one word by hand</Text></Pressable>
          </Card>
          <InlineNotice><Text style={textStyles.muted}>Selected files are read on this phone. You review every suggestion before it is added.</Text></InlineNotice>
          <SectionHeader title="Your shelves" />
          <View style={styles.shelfRows}>{CATEGORIES.map((category, index) => <View key={category} style={[styles.shelfRow, index < CATEGORIES.length - 1 && styles.shelfBorder]}><Text style={styles.shelfTitle}>{category}</Text><Text style={styles.shelfCount}>0 words</Text></View>)}</View>
        </>
      ) : (
        <>
          <View style={styles.countBar}><View><Eyebrow>YOUR COLLECTION</Eyebrow><Text style={styles.countTitle}>{data.words.length} {data.words.length === 1 ? "word" : "words"}</Text></View><Pressable onPress={exportCsv} disabled={exporting} style={styles.exportButton}><Ionicons name={exporting ? "hourglass-outline" : "download-outline"} size={16} color={C.green} /><Text style={styles.exportText}>{exporting ? "Preparing" : "Export CSV"}</Text></Pressable></View>
          <View style={styles.searchBox}><Ionicons name="search-outline" size={18} color={C.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="Search your words" placeholderTextColor="#9A9C96" style={styles.searchInput} returnKeyType="search" /><Pressable onPress={() => setQuery("")} style={{ padding: 5 }}><Ionicons name={query ? "close-circle" : "options-outline"} size={17} color={C.muted} /></Pressable></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>{filters.map((category) => <Pill key={category} label={category} active={filter === category} onPress={() => setFilter(category)} />)}</ScrollView>
          <View style={styles.actionRow}><Pressable onPress={() => setImportVisible(true)} style={styles.actionTile}><Ionicons name="document-attach-outline" size={18} color={C.green} /><Text style={styles.actionTileText}>Import sheet</Text></Pressable><Pressable onPress={openAdd} style={styles.actionTile}><Ionicons name="add" size={19} color={C.green} /><Text style={styles.actionTileText}>Add word</Text></Pressable></View>
          {groups.length ? groups.map((group) => <View key={group.category}>
            <SectionHeader title={group.category} trailing={<Text style={styles.groupCount}>{group.words.length}</Text>} />
            <Card style={styles.wordGroup}>
              {group.words.map((word, index) => <View key={word.id}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.wordRow}>
                  <Pressable onPress={() => openEdit(word)} style={{ flex: 1 }}>
                    <Text style={styles.dari}>{word.dari}</Text>
                    {word.persianScript ? <Text style={styles.persian}>{word.persianScript}</Text> : null}
                    <Text style={styles.english}>{word.english}</Text>
                    {word.formLabel ? <Text style={styles.formLabel}>{word.formLabel} · present tense</Text> : null}
                    {word.notes ? <Text style={styles.wordNotes} numberOfLines={2}>{word.notes}</Text> : null}
                    {word.attempts > 0 ? <Text style={styles.wordStats}>{word.correct} / {word.attempts} recalled</Text> : null}
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${word.dari}`} onPress={() => openEdit(word)} style={styles.rowIcon}><Ionicons name="create-outline" size={17} color={C.muted} /></Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${word.dari}`} onPress={() => setRemoveTarget(word)} style={styles.rowIcon}><Ionicons name="trash-outline" size={17} color={C.muted} /></Pressable>
                </View>
              </View>)}
            </Card>
          </View>) : <Card style={styles.noResults}><Text style={styles.noResultsTitle}>Nothing on this shelf yet.</Text><Text style={textStyles.muted}>Try another category or add your next word.</Text></Card>}
          <InlineNotice><Text style={textStyles.muted}>Your vocabulary stays on this phone. Use Export CSV for a portable copy whenever you like.</Text></InlineNotice>
        </>
      )}
      {editorVisible ? <WordEditorModal key={editing?.id ?? "new-word"} visible={editorVisible} initial={editing} onClose={() => { setEditorVisible(false); setEditing(null); }} onSave={saveWord} /> : null}
      <ConversationPromptModal visible={conversationVisible} onClose={() => setConversationVisible(false)} onSave={(draft) => { addConversationPrompt(draft); setConversationVisible(false); setNotice("Your question is ready for practice."); }} />
      <ImportWordsModal visible={importVisible} onClose={() => setImportVisible(false)} onAdd={importWords} />
      <Modal visible={Boolean(removeTarget)} transparent animationType="fade" onRequestClose={() => setRemoveTarget(null)}>
        <View style={styles.removeBackdrop}><View style={styles.removeDialog}><Eyebrow>WORD BANK</Eyebrow><Text style={styles.removeTitle}>Remove this word?</Text><Text style={[textStyles.muted, { marginTop: 5 }]}>{removeTarget?.dari} · {removeTarget?.english}</Text><View style={styles.removeActions}><Pressable onPress={() => setRemoveTarget(null)} style={styles.cancelRemove}><Text style={styles.cancelText}>Keep it</Text></Pressable><Pressable onPress={() => { if (removeTarget) removeWord(removeTarget.id); setRemoveTarget(null); setNotice("Word removed from your bank."); }} style={styles.confirmRemove}><Text style={styles.confirmText}>Remove</Text></Pressable></View></View></View>
      </Modal>
      <Modal visible={Boolean(removeConversationTarget)} transparent animationType="fade" onRequestClose={() => setRemoveConversationTarget(null)}>
        <View style={styles.removeBackdrop}><View style={styles.removeDialog}><Eyebrow>CONVERSATION PROMPT</Eyebrow><Text style={styles.removeTitle}>Remove this question?</Text><Text style={[textStyles.muted, { marginTop: 5 }]}>{removeConversationTarget?.questionDari}</Text><View style={styles.removeActions}><Pressable onPress={() => setRemoveConversationTarget(null)} style={styles.cancelRemove}><Text style={styles.cancelText}>Keep it</Text></Pressable><Pressable onPress={() => { if (removeConversationTarget) removeConversationPrompt(removeConversationTarget.id); setRemoveConversationTarget(null); setNotice("Conversation question removed."); }} style={styles.confirmRemove}><Text style={styles.confirmText}>Remove</Text></Pressable></View></View></View>
      </Modal>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  toast: { flexDirection: "row", gap: 7, alignItems: "center", padding: 11, backgroundColor: C.mint, borderRadius: 12, marginBottom: 12 },
  toastText: { color: C.green, fontSize: 12, fontWeight: "600", flex: 1 },
  emptyCard: { padding: 19, marginTop: 2 },
  conversationCard: { marginBottom: 15 },
  conversationRow: { minHeight: 67, borderTopWidth: 1, borderTopColor: C.line, flexDirection: "row", alignItems: "center", paddingTop: 10, marginTop: 10, gap: 7 },
  emptyIcon: { width: 49, height: 49, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: C.mint },
  emptyTitle: { fontFamily: "serif", fontSize: 27, color: C.ink, marginTop: 5 },
  manualLink: { flexDirection: "row", gap: 6, alignItems: "center", alignSelf: "center", paddingVertical: 14 },
  manualLinkText: { color: C.green, fontWeight: "700", fontSize: 13 },
  shelfRows: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 17, overflow: "hidden" },
  shelfRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 15, paddingVertical: 13 },
  shelfBorder: { borderBottomWidth: 1, borderBottomColor: C.line },
  shelfTitle: { color: C.ink, fontSize: 13, fontWeight: "600" },
  shelfCount: { color: C.muted, fontSize: 11 },
  countBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: -5, marginBottom: 17 },
  countTitle: { color: C.ink, fontSize: 22, fontFamily: "serif", marginTop: 3 },
  exportButton: { height: 38, paddingHorizontal: 12, backgroundColor: C.mint, borderRadius: 12, flexDirection: "row", gap: 6, alignItems: "center" },
  exportText: { color: C.green, fontSize: 11, fontWeight: "700" },
  searchBox: { height: 48, flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 12 },
  searchInput: { color: C.ink, flex: 1, fontSize: 14, height: 46 },
  filters: { gap: 7, paddingTop: 10, paddingBottom: 4 },
  actionRow: { flexDirection: "row", gap: 9, marginTop: 12 },
  actionTile: { flex: 1, height: 43, borderRadius: 13, borderColor: C.line, borderWidth: 1, backgroundColor: C.white, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  actionTileText: { color: C.green, fontSize: 12, fontWeight: "700" },
  groupCount: { color: C.muted, fontSize: 11 },
  wordGroup: { paddingVertical: 0, paddingHorizontal: 0, overflow: "hidden" },
  wordRow: { minHeight: 78, paddingHorizontal: 14, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 7 },
  dari: { color: C.ink, fontFamily: "serif", fontSize: 19, marginBottom: 1 },
  persian: { color: C.green, fontSize: 17, textAlign: "right", marginBottom: 2 },
  english: { color: C.muted, fontSize: 13 },
  formLabel: { color: C.green, fontSize: 10, marginTop: 3 },
  wordStats: { color: C.green, fontSize: 10, marginTop: 4 },
  wordNotes: { color: C.muted, fontSize: 11, lineHeight: 15, marginTop: 4 },
  rowIcon: { width: 34, height: 37, alignItems: "center", justifyContent: "center" },
  noResults: { marginTop: 20 },
  noResultsTitle: { color: C.ink, fontFamily: "serif", fontSize: 21, marginBottom: 4 },
  removeBackdrop: { flex: 1, backgroundColor: "rgba(25,28,24,0.35)", justifyContent: "center", paddingHorizontal: 25 },
  removeDialog: { backgroundColor: C.paper, borderRadius: 23, padding: 22 },
  removeTitle: { color: C.ink, fontFamily: "serif", fontSize: 25, marginTop: 9 },
  removeActions: { flexDirection: "row", gap: 9, marginTop: 24 },
  cancelRemove: { flex: 1, minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  cancelText: { color: C.ink, fontWeight: "700", fontSize: 13 },
  confirmRemove: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: C.red },
  confirmText: { color: C.white, fontWeight: "700", fontSize: 13 },
});
