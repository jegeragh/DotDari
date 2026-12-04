import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { ActionButton, C, Eyebrow, IconButton, ModalSurface, Pill, textStyles } from "@/components/dari/ui";
import { extractWordSheetText, importCategories, parsePastedWords, pickPdf, pickScreenshot, type PickedWordSheet } from "@/lib/dari/import";
import type { ConversationPrompt, ImportCandidate, Word, WordCategory } from "@/lib/dari/types";

const fieldStyle = { borderWidth: 1, borderColor: C.line, borderRadius: 14, backgroundColor: C.white, paddingHorizontal: 14, paddingVertical: 13, color: C.ink, fontSize: 15 } as const;

export function WordEditorModal({ visible, initial, onClose, onSave }: {
  visible: boolean; initial?: Word | null; onClose: () => void; onSave: (draft: { dari: string; english: string; category: WordCategory }) => void;
}) {
  const [dari, setDari] = useState(initial?.dari ?? "");
  const [english, setEnglish] = useState(initial?.english ?? "");
  const [category, setCategory] = useState<WordCategory>(initial?.category ?? "Themes");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!visible) return;
    setDari(initial?.dari ?? ""); setEnglish(initial?.english ?? ""); setCategory(initial?.category ?? "Themes"); setError("");
  }, [visible, initial?.id]);
  const save = () => {
    if (!dari.trim() || !english.trim()) { setError("Add both the Franco Dari word and its English meaning."); return; }
    onSave({ dari, english, category }); setError(""); setDari(""); setEnglish(""); setCategory("Themes");
  };
  return <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
    <ModalSurface>
      <View style={styles.topbar}><IconButton icon="close" onPress={onClose} accessibilityLabel="Close word form" /><Text style={styles.topbarTitle}>{initial ? "Edit word" : "Add a word"}</Text><View style={{ width: 42 }} /></View>
      <ScrollView contentContainerStyle={{ paddingTop: 28, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <Eyebrow>YOUR WORD BANK</Eyebrow><Text style={styles.title}>{initial ? "A word you know." : "One word to begin."}</Text><Text style={[textStyles.muted, { marginBottom: 21 }]}>Write Dari in Franco Dari, then add the meaning you use.</Text>
        <Text style={styles.label}>Franco Dari</Text><TextInput value={dari} onChangeText={setDari} placeholder="e.g. salam" placeholderTextColor="#9A9C96" autoCapitalize="none" style={fieldStyle} />
        <Text style={[styles.label, { marginTop: 16 }]}>Meaning in English</Text><TextInput value={english} onChangeText={setEnglish} placeholder="e.g. hello" placeholderTextColor="#9A9C96" style={fieldStyle} />
        <Text style={[styles.label, { marginTop: 17 }]}>A shelf for this word</Text>
        <View style={styles.categoryGrid}>{importCategories.map((item) => <Pill key={item} label={item} active={item === category} onPress={() => setCategory(item)} />)}</View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <ActionButton label={initial ? "Save changes" : "Add to my bank"} onPress={save} icon="checkmark" disabled={!dari.trim() || !english.trim()} style={{ marginTop: 25 }} />
      </ScrollView>
    </ModalSurface>
  </Modal>;
}

export function ConversationPromptModal({ visible, onClose, onSave }: {
  visible: boolean;
  onClose: () => void;
  onSave: (draft: Omit<ConversationPrompt, "id" | "addedAt">) => void;
}) {
  const [question, setQuestion] = useState("");
  const [hint, setHint] = useState("");
  const [responses, setResponses] = useState(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [error, setError] = useState("");
  const save = () => {
    const clean = responses.map((value) => value.trim());
    if (!question.trim() || clean.some((value) => !value)) { setError("Add the Dari question and all four possible replies."); return; }
    if (new Set(clean.map((value) => value.toLocaleLowerCase())).size !== 4) { setError("Each reply must be different."); return; }
    onSave({ questionDari: question.trim(), englishHint: hint.trim(), responses: clean, correctResponse: clean[correctIndex] });
    setQuestion(""); setHint(""); setResponses(["", "", "", ""]); setCorrectIndex(0); setError("");
  };
  return <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
    <ModalSurface>
      <View style={styles.topbar}><IconButton icon="close" onPress={onClose} accessibilityLabel="Close question form" /><Text style={styles.topbarTitle}>Add a conversation</Text><View style={{ width: 42 }} /></View>
      <ScrollView contentContainerStyle={{ paddingTop: 25, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <Eyebrow>YOUR OWN DARI · FRANCO DARI</Eyebrow><Text style={styles.title}>A question, a fitting reply.</Text>
        <Text style={[textStyles.muted, { marginBottom: 17 }]}>Write a question you know in Dari, then four possible Dari replies. Mark the one that makes sense. This content stays on your phone.</Text>
        <Text style={styles.label}>Question in Dari</Text>
        <TextInput value={question} onChangeText={setQuestion} placeholder="Write the question in Franco Dari" placeholderTextColor="#9A9C96" style={fieldStyle} autoCapitalize="none" />
        <Text style={[styles.label, { marginTop: 14 }]}>Optional English hint</Text>
        <TextInput value={hint} onChangeText={setHint} placeholder="What the question means" placeholderTextColor="#9A9C96" style={fieldStyle} />
        <Text style={[styles.label, { marginTop: 18 }]}>Four possible replies · tap the fitting one</Text>
        {responses.map((value, index) => <View key={index} style={{ flexDirection: "row", gap: 8, alignItems: "center", marginTop: 8 }}>
          <TextInput value={value} onChangeText={(text) => setResponses((current) => current.map((entry, i) => i === index ? text : entry))} placeholder={`Possible reply ${index + 1}`} placeholderTextColor="#9A9C96" style={[fieldStyle, { flex: 1 }]} autoCapitalize="none" />
          <Pressable accessibilityRole="radio" accessibilityState={{ selected: correctIndex === index }} onPress={() => setCorrectIndex(index)} style={{ minHeight: 42, paddingHorizontal: 10, borderRadius: 12, justifyContent: "center", backgroundColor: correctIndex === index ? C.mint : C.white, borderWidth: 1, borderColor: correctIndex === index ? C.green : C.line }}>
            <Text style={{ color: correctIndex === index ? C.green : C.muted, fontSize: 10, fontWeight: "700" }}>{correctIndex === index ? "FITS" : "MARK"}</Text>
          </Pressable>
        </View>)}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <ActionButton label="Save question" onPress={save} icon="checkmark" disabled={!question.trim() || responses.some((value) => !value.trim())} style={{ marginTop: 22 }} />
      </ScrollView>
    </ModalSurface>
  </Modal>;
}

export function ImportWordsModal({ visible, onClose, onAdd }: {
  visible: boolean; onClose: () => void; onAdd: (rows: Array<Pick<ImportCandidate, "dari" | "english" | "category">>) => number;
}) {
  const [file, setFile] = useState<PickedWordSheet | null>(null);
  const [rawText, setRawText] = useState("");
  const [rows, setRows] = useState<ImportCandidate[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const reset = () => { setFile(null); setRawText(""); setRows([]); setBusy(false); setError(""); };
  const close = () => { reset(); onClose(); };

  async function choose(kind: "pdf" | "image") {
    setError(""); setBusy(true);
    try {
      const picked = kind === "pdf" ? await pickPdf() : await pickScreenshot();
      if (!picked) { setBusy(false); return; }
      setFile(picked);
      const text = await extractWordSheetText(picked);
      setRawText(text);
      const candidates = parsePastedWords(text);
      setRows(candidates);
      if (!candidates.length) setError("I couldn’t find clear word pairs in that file. Check the text below, or paste a line in the form Franco Dari — English.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "That file could not be read. You can paste its words below.");
    } finally { setBusy(false); }
  }

  function analyzeText() {
    const next = parsePastedWords(rawText);
    setRows(next);
    setError(next.length ? "Review every suggestion before adding it." : "No clear pairs yet. Try separating each Dari word and English meaning with a dash, comma, or tab.");
  }

  function patchRow(id: string, patch: Partial<ImportCandidate>) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...patch } : row));
  }

  function addRows() {
    const selected = rows.filter((row) => row.included && row.dari.trim() && row.english.trim());
    onAdd(selected.map(({ dari, english, category }) => ({ dari, english, category })));
    reset(); onClose();
  }

  const included = rows.filter((row) => row.included && row.dari.trim() && row.english.trim()).length;
  return <Modal visible={visible} animationType="slide" onRequestClose={close}>
    <ModalSurface>
      <View style={styles.topbar}><IconButton icon="close" onPress={close} accessibilityLabel="Close word import" /><Text style={styles.topbarTitle}>Bring in your words</Text><View style={{ width: 42 }} /></View>
      <ScrollView contentContainerStyle={{ paddingTop: 24, paddingBottom: 30 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Eyebrow>PRIVATE ON-DEVICE IMPORT</Eyebrow><Text style={styles.title}>Your sheet, gently sorted.</Text><Text style={[textStyles.muted, { marginBottom: 17 }]}>Choose a PDF or screenshot. Any text is read on this phone, then you can correct each suggestion before it enters your bank.</Text>
        <View style={styles.pickRow}>
          <Pressable disabled={busy} onPress={() => choose("pdf")} style={styles.pickCard}><Ionicons name="document-text-outline" size={21} color={C.green} /><Text style={styles.pickTitle}>Choose a PDF</Text><Text style={styles.pickSub}>Text-based PDF</Text></Pressable>
          <Pressable disabled={busy} onPress={() => choose("image")} style={styles.pickCard}><Ionicons name="image-outline" size={21} color={C.green} /><Text style={styles.pickTitle}>Choose screenshot</Text><Text style={styles.pickSub}>Photo library · OCR</Text></Pressable>
        </View>
        {busy ? <View style={styles.loadingRow}><Text style={textStyles.muted}>Reading {file?.name ?? "your word sheet"} on this phone…</Text></View> : null}
        {file && !busy ? <View style={styles.fileTag}><Ionicons name={file.kind === "pdf" ? "document-text" : "image"} size={15} color={C.green} /><Text style={styles.fileName} numberOfLines={1}>{file.name}</Text><Text style={styles.localTag}>ON PHONE</Text></View> : null}
        {error ? <View style={styles.infoNotice}><Text style={styles.infoText}>{error}</Text></View> : null}
        {(!rows.length || error.includes("couldn’t") || error.includes("could not") || error.includes("couldn’t")) ? <>
          <Text style={[styles.label, { marginTop: 19 }]}>Or paste / adjust the extracted text</Text>
          <TextInput value={rawText} onChangeText={setRawText} multiline placeholder={'salam — hello\nkhub — good'} placeholderTextColor="#9A9C96" style={[fieldStyle, { minHeight: 112, textAlignVertical: "top", marginTop: 8 }]} />
          <Pressable onPress={analyzeText} style={styles.parseLink}><Ionicons name="scan-outline" size={16} color={C.green} /><Text style={styles.parseLinkText}>Find word pairs</Text></Pressable>
        </> : null}
        {rows.length > 0 ? <>
          <View style={styles.reviewHeading}><View><Eyebrow>REVIEW BEFORE SAVING</Eyebrow><Text style={styles.reviewCount}>{included} suggestions</Text></View><Text style={styles.reviewAside}>Tap a shelf to change it</Text></View>
          {rows.map((row) => <View key={row.id} style={[styles.suggestion, !row.included && { opacity: 0.45 }]}>
            <View style={styles.rowHeader}><Text style={styles.rowIndex}>{String(rows.indexOf(row) + 1).padStart(2, "0")}</Text><Pressable onPress={() => patchRow(row.id, { included: !row.included })} style={[styles.includeToggle, row.included && styles.includeToggleActive]}><Ionicons name={row.included ? "checkmark" : "add"} size={15} color={row.included ? C.white : C.muted} /></Pressable></View>
            <TextInput value={row.dari} onChangeText={(value) => patchRow(row.id, { dari: value })} placeholder="Franco Dari" placeholderTextColor="#9A9C96" autoCapitalize="none" style={[fieldStyle, styles.suggestionInput, { fontFamily: "serif" }]} />
            <TextInput value={row.english} onChangeText={(value) => patchRow(row.id, { english: value })} placeholder="English meaning" placeholderTextColor="#9A9C96" style={[fieldStyle, styles.suggestionInput]} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 3 }}>{importCategories.map((category) => <Pill key={category} label={category} active={row.category === category} onPress={() => patchRow(row.id, { category })} />)}</ScrollView>
          </View>)}
          <ActionButton label={`Add ${included} ${included === 1 ? "word" : "words"} to my bank`} onPress={addRows} icon="add-circle-outline" disabled={included === 0} style={{ marginTop: 13 }} />
        </> : null}
        <Text style={styles.privacyNote}>No account needed. Imported words are never sent to a service.</Text>
      </ScrollView>
    </ModalSurface>
  </Modal>;
}

const styles = StyleSheet.create({
  topbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  topbarTitle: { color: C.ink, fontSize: 15, fontWeight: "700" },
  title: { color: C.ink, fontFamily: "serif", fontSize: 31, lineHeight: 37, letterSpacing: -0.45, marginTop: 8, marginBottom: 8 },
  label: { color: C.ink, fontSize: 13, fontWeight: "700", marginBottom: 8 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 3 },
  error: { color: C.red, fontSize: 12, marginTop: 11 },
  pickRow: { flexDirection: "row", gap: 10 },
  pickCard: { flex: 1, minHeight: 104, padding: 13, borderRadius: 17, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, justifyContent: "center", gap: 4 },
  pickTitle: { color: C.ink, fontSize: 12, fontWeight: "700", marginTop: 3 },
  pickSub: { color: C.muted, fontSize: 10 },
  loadingRow: { paddingVertical: 15, alignItems: "center" },
  fileTag: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: C.mint, borderRadius: 12, marginTop: 12, padding: 11 },
  fileName: { flex: 1, fontSize: 12, color: C.green, fontWeight: "600" },
  localTag: { fontSize: 8, color: C.green, fontWeight: "800", letterSpacing: 0.8 },
  infoNotice: { backgroundColor: C.peach, borderRadius: 12, padding: 12, marginTop: 12 },
  infoText: { color: C.ink, fontSize: 12, lineHeight: 17 },
  parseLink: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, paddingVertical: 10 },
  parseLinkText: { color: C.green, fontWeight: "700", fontSize: 12 },
  reviewHeading: { marginTop: 20, marginBottom: 8, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  reviewCount: { color: C.ink, fontSize: 19, fontWeight: "700", marginTop: 4 },
  reviewAside: { color: C.muted, fontSize: 10, paddingBottom: 3 },
  suggestion: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 12, marginBottom: 10, gap: 8 },
  rowHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 25 },
  rowIndex: { fontSize: 10, fontWeight: "700", color: C.muted, letterSpacing: 1 },
  includeToggle: { width: 26, height: 26, borderRadius: 13, borderColor: C.line, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  includeToggleActive: { backgroundColor: C.green, borderColor: C.green },
  suggestionInput: { minHeight: 42, paddingVertical: 9, fontSize: 14, borderRadius: 11 },
  privacyNote: { textAlign: "center", color: C.muted, fontSize: 10, marginTop: 21, lineHeight: 16 },
});
