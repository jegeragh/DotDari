import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { ActionButton, C, Eyebrow, IconButton, ModalSurface, Pill, textStyles } from "@/components/dari/ui";
import { extractWordSheetText, importCategories, parsePastedWords, pickPdf, pickScreenshot, pickVocabularyCsv, type PickedWordSheet } from "@/lib/dari/import";
import { parseVocabularyCsv, type CsvImportIssue } from "@/lib/dari/csv-import";
import { trpc } from "@/lib/trpc";
import type { ConversationPrompt, ImportCandidate, Word, WordCategory } from "@/lib/dari/types";

const fieldStyle = { borderWidth: 1, borderColor: C.line, borderRadius: 14, backgroundColor: C.white, paddingHorizontal: 14, paddingVertical: 13, color: C.ink, fontSize: 15 } as const;
type PairCheck = { status: "match" | "uncertain" | "mismatch"; suggestedEnglish: string | null; note: string | null };

export function WordEditorModal({ visible, initial, onClose, onSave }: {
  visible: boolean; initial?: Word | null; onClose: () => void; onSave: (draft: { dari: string; english: string; category: WordCategory; persianScript?: string; notes?: string }) => void;
}) {
  const [dari, setDari] = useState(initial?.dari ?? "");
  const [persianScript, setPersianScript] = useState(initial?.persianScript ?? "");
  const [english, setEnglish] = useState(initial?.english ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [category, setCategory] = useState<WordCategory>(initial?.category ?? "Themes");
  const [error, setError] = useState("");
  const save = () => {
    if (!dari.trim() || !english.trim()) { setError("Add both the Franco Dari word and its English meaning."); return; }
    onSave({ dari, english, category, persianScript: persianScript.trim() || undefined, notes: notes.trim() || undefined }); setError(""); setDari(""); setPersianScript(""); setEnglish(""); setNotes(""); setCategory("Themes");
  };
  return <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
    <ModalSurface>
      <View style={styles.topbar}><IconButton icon="close" onPress={onClose} accessibilityLabel="Close word form" /><Text style={styles.topbarTitle}>{initial ? "Edit word" : "Add a word"}</Text><View style={{ width: 42 }} /></View>
      <ScrollView contentContainerStyle={{ paddingTop: 28, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <Eyebrow>YOUR WORD BANK</Eyebrow><Text style={styles.title}>{initial ? "A word you know." : "One word to begin."}</Text><Text style={[textStyles.muted, { marginBottom: 21 }]}>Write the Franco Dari form and English meaning. Persian script is optional.</Text>
        <Text style={styles.label}>Franco Dari</Text><TextInput value={dari} onChangeText={setDari} placeholder="e.g. salam" placeholderTextColor="#9A9C96" autoCapitalize="none" style={fieldStyle} />
        <Text style={[styles.label, { marginTop: 16 }]}>Persian script · optional</Text><TextInput value={persianScript} onChangeText={setPersianScript} placeholder="e.g. سلام" placeholderTextColor="#9A9C96" style={[fieldStyle, { textAlign: "right" }]} />
        <Text style={[styles.label, { marginTop: 16 }]}>Meaning in English</Text><TextInput value={english} onChangeText={setEnglish} placeholder="e.g. hello" placeholderTextColor="#9A9C96" style={fieldStyle} />
        <Text style={[styles.label, { marginTop: 16 }]}>Notes · optional</Text><TextInput value={notes} onChangeText={setNotes} placeholder="A hint or context from your sheet" placeholderTextColor="#9A9C96" style={[fieldStyle, { minHeight: 68, textAlignVertical: "top" }]} multiline />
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
  visible: boolean; onClose: () => void; onAdd: (rows: Pick<ImportCandidate, "dari" | "english" | "category" | "persianScript" | "conjugationGroup" | "formLabel" | "notes">[]) => number;
}) {
  const [step, setStep] = useState<"input" | "review">("input");
  const [file, setFile] = useState<PickedWordSheet | null>(null);
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [sourceKind, setSourceKind] = useState<"text" | "ai" | "csv" | null>(null);
  const [csvSummary, setCsvSummary] = useState<{ sourceRows: number; duplicates: number; issues: CsvImportIssue[] } | null>(null);
  const [rawText, setRawText] = useState("");
  const [rows, setRows] = useState<ImportCandidate[]>([]);
  const [pairChecks, setPairChecks] = useState<Record<string, PairCheck>>({});
  const [checkProgress, setCheckProgress] = useState(0);
  const [expandedCsvRowId, setExpandedCsvRowId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyAction, setBusyAction] = useState<"file" | "ai" | "check" | null>(null);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const translateMutation = trpc.dari.enrichWords.useMutation();
  const checkPairsMutation = trpc.dari.checkPairs.useMutation();
  const reset = () => {
    requestId.current += 1;
    setStep("input"); setFile(null); setCsvFileName(null); setSourceKind(null); setCsvSummary(null); setRawText(""); setRows([]); setPairChecks({}); setCheckProgress(0); setExpandedCsvRowId(null); setBusy(false); setBusyAction(null); setError("");
  };
  const close = () => { reset(); onClose(); };

  async function choose(kind: "pdf" | "image") {
    const currentRequest = ++requestId.current;
    setError(""); setBusy(true); setBusyAction("file");
    try {
      const picked = kind === "pdf" ? await pickPdf() : await pickScreenshot();
      if (currentRequest !== requestId.current || !picked) return;
      const text = await extractWordSheetText(picked);
      if (currentRequest !== requestId.current) return;
      setFile(picked);
      setCsvFileName(null); setSourceKind(null); setCsvSummary(null); setPairChecks({});
      setRawText(text);
      if (!text.trim()) setError("No readable text was found. Paste the words into the box instead.");
    } catch (reason) {
      if (currentRequest === requestId.current) setError(reason instanceof Error ? reason.message : "That file could not be read. Paste the words instead.");
    } finally {
      if (currentRequest === requestId.current) { setBusy(false); setBusyAction(null); }
    }
  }

  async function chooseCsv() {
    const currentRequest = ++requestId.current;
    setError(""); setBusy(true); setBusyAction("file");
    try {
      const picked = await pickVocabularyCsv();
      if (currentRequest !== requestId.current || !picked) return;
      const parsed = parseVocabularyCsv(picked.text);
      if (currentRequest !== requestId.current) return;
      setFile(null); setCsvFileName(picked.name); setRawText(""); setRows(parsed.rows);
      setSourceKind("csv"); setCsvSummary({ sourceRows: parsed.sourceRows, duplicates: parsed.duplicates, issues: parsed.issues });
      setPairChecks({}); setCheckProgress(0); setExpandedCsvRowId(null); setStep("review");
    } catch (reason) {
      if (currentRequest === requestId.current) setError(reason instanceof Error ? reason.message : "That CSV could not be read. Choose another file.");
    } finally {
      if (currentRequest === requestId.current) { setBusy(false); setBusyAction(null); }
    }
  }

  function reviewPairs() {
    const suggestions = parsePastedWords(rawText);
    if (!suggestions.length) {
      setError("No Dari–English pairs found. Use the AI option for Persian-only words or verb forms.");
      return;
    }
    setRows(suggestions); setSourceKind("text"); setPairChecks({}); setCsvSummary(null); setError(""); setStep("review");
  }

  async function translateText() {
    if (!rawText.trim() || busy) return;
    const currentRequest = ++requestId.current;
    setError(""); setBusy(true); setBusyAction("ai");
    try {
      const result = await translateMutation.mutateAsync({ text: rawText.trim() });
      if (currentRequest !== requestId.current) return;
      setRows(result.items); setSourceKind("ai"); setPairChecks({}); setCsvSummary(null); setStep("review");
    } catch (reason) {
      if (currentRequest === requestId.current) setError(reason instanceof Error ? reason.message : "Translation did not work. Your words were not saved. Try again.");
    } finally {
      if (currentRequest === requestId.current) { setBusy(false); setBusyAction(null); }
    }
  }

  function patchRow(id: string, patch: Partial<ImportCandidate>) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...patch } : row));
    if (patch.dari !== undefined || patch.english !== undefined) {
      setPairChecks((current) => { const next = { ...current }; delete next[id]; return next; });
    }
  }

  function removeRow(id: string) {
    setRows((current) => current.filter((row) => row.id !== id));
    setPairChecks((current) => { const next = { ...current }; delete next[id]; return next; });
  }

  async function checkTranslations() {
    const pairs = rows.filter((row) => row.dari.trim() && row.english.trim());
    if (!pairs.length || busy) return;
    const currentRequest = ++requestId.current;
    setError(""); setBusy(true); setBusyAction("check"); setPairChecks({}); setCheckProgress(0);
    try {
      for (let start = 0; start < pairs.length; start += 20) {
        const batch = pairs.slice(start, start + 20);
        const response = await checkPairsMutation.mutateAsync({ pairs: batch.map(({ id, dari, english }) => ({ id, dari: dari.trim(), english: english.trim() })) });
        if (currentRequest !== requestId.current) return;
        setPairChecks((current) => ({ ...current, ...Object.fromEntries(response.results.map((result) => [result.id, result])) }));
        setCheckProgress(Math.min(start + batch.length, pairs.length));
      }
    } catch (reason) {
      if (currentRequest === requestId.current) setError(reason instanceof Error ? reason.message : "The translation check did not finish. Your words have not been saved; try again.");
    } finally {
      if (currentRequest === requestId.current) { setBusy(false); setBusyAction(null); }
    }
  }

  function addRows() {
    const selected = rows.filter((row) => row.dari.trim() && row.english.trim());
    if (!selected.length) return;
    onAdd(selected.map(({ dari, english, category, persianScript, conjugationGroup, formLabel, notes }) => ({ dari, english, category, persianScript, conjugationGroup, formLabel, notes })));
    close();
  }

  const lineCount = rawText.split(/\r?\n/).filter((line) => line.trim()).length;
  const readyCount = rows.filter((row) => row.dari.trim() && row.english.trim()).length;
  const checkedCount = Object.keys(pairChecks).length;
  const tooManyLines = lineCount > 12;

  return <Modal visible={visible} animationType="slide" onRequestClose={close}>
    <ModalSurface>
      <View style={styles.importFrame}>
        <View style={styles.topbar}>
          <IconButton icon="close" onPress={close} accessibilityLabel="Close word import" />
          <Text style={styles.topbarTitle}>{step === "input" ? "Add words" : "Review words"}</Text>
          <View style={{ width: 42 }} />
        </View>
        {step === "input" ? <ScrollView contentContainerStyle={styles.importContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.stepLine}><View style={styles.stepActive}><Text style={styles.stepNumber}>1</Text></View><Text style={styles.stepLabel}>Add text</Text><View style={styles.stepRule} /><View style={styles.stepIdle}><Text style={styles.stepIdleText}>2</Text></View><Text style={styles.stepIdleLabel}>Review</Text></View>
          <Eyebrow>YOUR WORD BANK</Eyebrow>
          <Text style={styles.title}>What words do you have?</Text>
          <Text style={[textStyles.muted, { marginBottom: 14 }]}>Choose your CSV for the quickest import, or paste words below.</Text>
          <ActionButton label="Choose vocabulary CSV" icon="document-attach-outline" onPress={chooseCsv} loading={busyAction === "file"} disabled={busy} style={{ marginBottom: 17 }} />

          <TextInput
            value={rawText}
            onChangeText={(value) => { setRawText(value); setError(""); }}
            multiline
            maxLength={2000}
            placeholder={'سلام\nرفتن\nI go'}
            placeholderTextColor="#9A9C96"
            style={[fieldStyle, styles.sourceInput]}
            accessibilityLabel="Paste Persian, Dari, or English words"
          />
          <View style={styles.inputMeta}>
            <Text style={styles.helperText}>{lineCount}/12 lines · 2,000 characters max</Text>
            {file || csvFileName ? <Text style={styles.fileName} numberOfLines={1}>{csvFileName ?? file?.name}</Text> : null}
          </View>
          {tooManyLines ? <Text style={styles.error}>Use 12 lines or fewer. You can split a larger list into batches.</Text> : null}

          <View style={styles.fileActions}>
            <Pressable accessibilityRole="button" onPress={() => choose("pdf")} disabled={busy} style={styles.fileAction}>
              <Ionicons name="document-text-outline" size={17} color={C.green} /><Text style={styles.fileActionText}>Choose PDF</Text>
            </Pressable>
            <View style={styles.fileDivider} />
            <Pressable accessibilityRole="button" onPress={() => choose("image")} disabled={busy} style={styles.fileAction}>
              <Ionicons name="image-outline" size={17} color={C.green} /><Text style={styles.fileActionText}>Choose screenshot</Text>
            </Pressable>
          </View>
          <Text style={styles.fileHint}>File text is read on this phone. Persian OCR may miss words, so check the text above.</Text>

          {busy ? <View style={styles.loadingRow}><Text style={textStyles.muted}>{busyAction === "file" ? "Reading your file on this phone…" : "Translating your text…"}</Text></View> : null}
          {error ? <View style={styles.errorNotice}><Text style={styles.errorNoticeText}>{error}</Text></View> : null}

          <Text style={styles.sectionLabel}>Choose what to do</Text>
          <ActionButton label="Find Dari–English pairs" icon="scan-outline" onPress={reviewPairs} secondary disabled={!rawText.trim() || busy} style={{ marginTop: 8 }} />
          <View style={styles.privacyNotice}>
            <Ionicons name="lock-closed-outline" size={16} color={C.green} />
            <Text style={styles.privacyText}>AI receives only this text when you tap below. Nothing is saved until you review it.</Text>
          </View>
          <ActionButton label="Translate or conjugate with AI" icon="language-outline" onPress={translateText} loading={busyAction === "ai"} disabled={!rawText.trim() || tooManyLines || busy} style={{ marginTop: 9 }} />
        </ScrollView> : <>
          <ScrollView contentContainerStyle={styles.importContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.stepLine}><View style={styles.stepDone}><Ionicons name="checkmark" size={14} color={C.white} /></View><Text style={styles.stepDoneLabel}>Add text</Text><View style={styles.stepRuleActive} /><View style={styles.stepActive}><Text style={styles.stepNumber}>2</Text></View><Text style={styles.stepLabel}>Review</Text></View>
            <Eyebrow>CHECK BEFORE SAVING</Eyebrow>
            <Text style={styles.title}>{readyCount} {readyCount === 1 ? "word" : "words"} to review</Text>
            <Text style={[textStyles.muted, { marginBottom: 11 }]}>{sourceKind === "csv" ? "Tap any row to edit it. Remove rows you do not want." : "Fix anything that looks wrong. Remove a row to leave it out."}</Text>
            {sourceKind === "csv" ? <View style={styles.csvSummary}>
              <Text style={styles.csvSummaryText}>{csvFileName} · {csvSummary?.sourceRows ?? readyCount} rows read on this phone</Text>
              {(csvSummary?.duplicates ?? 0) > 0 ? <Text style={styles.csvSummaryText}>{csvSummary?.duplicates} duplicate {csvSummary?.duplicates === 1 ? "pair was" : "pairs were"} skipped.</Text> : null}
              {(csvSummary?.issues.length ?? 0) > 0 ? <Text style={styles.csvSummaryText}>{csvSummary?.issues.length} incomplete {csvSummary?.issues.length === 1 ? "row was" : "rows were"} skipped.</Text> : null}
              {csvSummary?.issues.slice(0, 3).map((issue) => <Text key={`${issue.line}-${issue.message}`} style={styles.csvIssue}>Row {issue.line}: {issue.message} {issue.preview ? `(${issue.preview})` : ""}</Text>)}
            </View> : null}
            <Pressable accessibilityRole="button" onPress={() => { requestId.current += 1; setBusy(false); setBusyAction(null); setStep("input"); }} style={styles.editSource}>
              <Ionicons name="arrow-back" size={15} color={C.green} /><Text style={styles.editSourceText}>{sourceKind === "csv" ? "Choose another file" : "Back to my text"}</Text>
            </Pressable>
            {sourceKind === "csv" ? <>
              <View style={styles.privacyNotice}>
                <Ionicons name="lock-closed-outline" size={16} color={C.green} />
                <Text style={styles.privacyText}>Optional: only Dari and English pairs are sent for AI checking. The CSV and Notes stay on your phone. The check can flag concerns, not guarantee every translation.</Text>
              </View>
              <ActionButton label={busyAction === "check" ? `Checking ${checkProgress} of ${readyCount}…` : checkedCount ? "Check pairs again" : "Check Dari–English pairs"} icon="checkmark-circle-outline" onPress={checkTranslations} loading={busyAction === "check"} disabled={!readyCount || busy} secondary style={{ marginTop: 9 }} />
              {checkedCount > 0 ? <Text style={styles.checkProgress}>{checkedCount} of {readyCount} pairs checked</Text> : null}
            </> : null}
            {error ? <View style={styles.errorNotice}><Text style={styles.errorNoticeText}>{error}</Text></View> : null}
            {rows.length === 0 ? <View style={styles.errorNotice}><Text style={styles.errorNoticeText}>There are no words left to add. Go back and try again.</Text></View> : null}
            {rows.map((row, index) => sourceKind === "csv" ? <View key={row.id} style={styles.csvReviewCard}>
              <View style={styles.reviewHeader}>
                <View style={styles.rowTitleWrap}><Text style={styles.rowIndex}>{index + 1}</Text><Text style={styles.formLabel}>{row.formLabel || row.category}</Text></View>
                <View style={styles.csvCardActions}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${row.dari}`} onPress={() => setExpandedCsvRowId(expandedCsvRowId === row.id ? null : row.id)} style={styles.removeRow}>
                    <Ionicons name={expandedCsvRowId === row.id ? "checkmark" : "create-outline"} size={15} color={C.green} /><Text style={styles.editSourceText}>{expandedCsvRowId === row.id ? "Done" : "Edit"}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${row.english || `word ${index + 1}`}`} onPress={() => removeRow(row.id)} style={styles.removeRow}>
                    <Ionicons name="close" size={16} color={C.muted} /><Text style={styles.removeRowText}>Remove</Text>
                  </Pressable>
                </View>
              </View>
              {row.persianScript ? <Text style={styles.csvPersian}>{row.persianScript}</Text> : null}
              <Pressable accessibilityRole="button" onPress={() => setExpandedCsvRowId(expandedCsvRowId === row.id ? null : row.id)} style={styles.csvPairText}>
                <Text style={styles.csvDari}>{row.dari || "Add Franco Dari"}</Text>
                <Text style={styles.csvEnglish}>{row.english || "Add English meaning"}</Text>
              </Pressable>
              {row.notes && expandedCsvRowId !== row.id ? <Text style={styles.csvNote} numberOfLines={2}>Note: {row.notes}</Text> : null}
              {pairChecks[row.id] ? <View style={[styles.checkBadge, pairChecks[row.id].status === "match" ? styles.checkMatch : pairChecks[row.id].status === "uncertain" ? styles.checkReview : styles.checkMismatch]}>
                <Text style={styles.checkBadgeText}>{pairChecks[row.id].status === "match" ? "Looks matched" : pairChecks[row.id].status === "uncertain" ? "Review this pair" : "Possible mismatch"}{pairChecks[row.id].note ? ` · ${pairChecks[row.id].note}` : ""}</Text>
              </View> : null}
              {pairChecks[row.id]?.status === "mismatch" && pairChecks[row.id].suggestedEnglish ? <Pressable accessibilityRole="button" onPress={() => patchRow(row.id, { english: pairChecks[row.id].suggestedEnglish ?? row.english })} style={styles.suggestionButton}>
                <Text style={styles.suggestionText}>Use suggestion: {pairChecks[row.id].suggestedEnglish}</Text>
              </Pressable> : null}
              {expandedCsvRowId === row.id ? <View style={styles.csvEditFields}>
                {row.persianScript ? <TextInput value={row.persianScript} onChangeText={(value) => patchRow(row.id, { persianScript: value })} placeholder="Persian script" placeholderTextColor="#9A9C96" style={[fieldStyle, styles.reviewInput, styles.persianInput]} /> : null}
                <TextInput value={row.dari} onChangeText={(value) => patchRow(row.id, { dari: value })} placeholder="Franco Dari" placeholderTextColor="#9A9C96" autoCapitalize="none" style={[fieldStyle, styles.reviewInput, styles.dariInput]} />
                <TextInput value={row.english} onChangeText={(value) => patchRow(row.id, { english: value })} placeholder="English meaning" placeholderTextColor="#9A9C96" style={[fieldStyle, styles.reviewInput]} />
                <TextInput value={row.formLabel ?? ""} onChangeText={(value) => patchRow(row.id, { formLabel: value })} placeholder="Verb person · optional" placeholderTextColor="#9A9C96" style={[fieldStyle, styles.reviewInput]} />
                <TextInput value={row.notes ?? ""} onChangeText={(value) => patchRow(row.id, { notes: value })} placeholder="Notes · optional" placeholderTextColor="#9A9C96" style={[fieldStyle, styles.reviewInput]} />
                <View style={styles.categoryGrid}>{importCategories.map((category) => <Pill key={category} label={category} active={row.category === category} onPress={() => patchRow(row.id, { category })} />)}</View>
              </View> : null}
            </View> : <View key={row.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View style={styles.rowTitleWrap}><Text style={styles.rowIndex}>{index + 1}</Text><Text style={styles.formLabel}>{row.formLabel || row.category}</Text></View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${row.english || `word ${index + 1}`}`} onPress={() => removeRow(row.id)} style={styles.removeRow}>
                  <Ionicons name="close" size={16} color={C.muted} /><Text style={styles.removeRowText}>Remove</Text>
                </Pressable>
              </View>
              {row.persianScript ? <TextInput value={row.persianScript} onChangeText={(value) => patchRow(row.id, { persianScript: value })} placeholder="Persian script" placeholderTextColor="#9A9C96" style={[fieldStyle, styles.reviewInput, styles.persianInput]} /> : null}
              <TextInput value={row.dari} onChangeText={(value) => patchRow(row.id, { dari: value })} placeholder="Franco Dari" placeholderTextColor="#9A9C96" autoCapitalize="none" style={[fieldStyle, styles.reviewInput, styles.dariInput]} />
              <TextInput value={row.english} onChangeText={(value) => patchRow(row.id, { english: value })} placeholder="English meaning" placeholderTextColor="#9A9C96" style={[fieldStyle, styles.reviewInput]} />
              {row.notes !== undefined ? <TextInput value={row.notes} onChangeText={(value) => patchRow(row.id, { notes: value })} placeholder="Notes" placeholderTextColor="#9A9C96" style={[fieldStyle, styles.reviewInput]} /> : null}
            </View>)}
          </ScrollView>
          <View style={styles.saveDock}>
            <ActionButton label={`Add ${readyCount} ${readyCount === 1 ? "word" : "words"} to my bank`} onPress={addRows} icon="checkmark" disabled={readyCount === 0} />
            <Text style={styles.saveHint}>Saved on this phone only.</Text>
          </View>
        </>}
      </View>
    </ModalSurface>
  </Modal>;
}

const styles = StyleSheet.create({
  topbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  topbarTitle: { color: C.ink, fontSize: 15, fontWeight: "700" },
  title: { color: C.ink, fontFamily: "serif", fontSize: 31, lineHeight: 37, letterSpacing: -0.45, marginTop: 8, marginBottom: 8 },
  label: { color: C.ink, fontSize: 13, fontWeight: "700", marginBottom: 8 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 3 },
  error: { color: C.red, fontSize: 12, marginTop: 8, lineHeight: 17 },
  importFrame: { flex: 1 },
  importContent: { paddingTop: 18, paddingBottom: 24 },
  stepLine: { flexDirection: "row", alignItems: "center", marginBottom: 22 },
  stepActive: { width: 23, height: 23, borderRadius: 12, backgroundColor: C.green, alignItems: "center", justifyContent: "center" },
  stepNumber: { color: C.white, fontSize: 11, fontWeight: "700" },
  stepIdle: { width: 23, height: 23, borderRadius: 12, backgroundColor: C.pale, alignItems: "center", justifyContent: "center" },
  stepIdleText: { color: C.muted, fontSize: 11, fontWeight: "700" },
  stepDone: { width: 23, height: 23, borderRadius: 12, backgroundColor: C.green, alignItems: "center", justifyContent: "center" },
  stepLabel: { color: C.green, fontSize: 11, fontWeight: "700", marginLeft: 7 },
  stepIdleLabel: { color: C.muted, fontSize: 11, marginLeft: 7 },
  stepDoneLabel: { color: C.green, fontSize: 11, fontWeight: "700", marginLeft: 7 },
  stepRule: { height: 1, flex: 1, backgroundColor: C.line, marginHorizontal: 9 },
  stepRuleActive: { height: 1, flex: 1, backgroundColor: C.green, marginHorizontal: 9 },
  sourceInput: { minHeight: 148, textAlignVertical: "top", lineHeight: 23, fontSize: 16, paddingTop: 14 },
  inputMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 7, minHeight: 18 },
  helperText: { color: C.muted, fontSize: 11 },
  fileName: { color: C.green, fontSize: 11, fontWeight: "600", maxWidth: "55%" },
  fileActions: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 13, minHeight: 40, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line },
  fileAction: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 40 },
  fileActionText: { color: C.green, fontSize: 12, fontWeight: "700" },
  fileDivider: { width: 1, height: 19, backgroundColor: C.line },
  fileHint: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 7 },
  csvSummary: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 13, padding: 11, gap: 4, marginBottom: 10 },
  csvSummaryText: { color: C.ink, fontSize: 11, lineHeight: 16 },
  csvIssue: { color: C.muted, fontSize: 10, lineHeight: 14 },
  loadingRow: { paddingVertical: 10, alignItems: "center" },
  errorNotice: { backgroundColor: C.peach, borderRadius: 12, padding: 11, marginTop: 10 },
  errorNoticeText: { color: C.ink, fontSize: 12, lineHeight: 17 },
  sectionLabel: { color: C.ink, fontSize: 13, fontWeight: "700", marginTop: 18 },
  privacyNotice: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: C.mint, borderRadius: 12, padding: 10, marginTop: 16 },
  privacyText: { flex: 1, color: C.ink, fontSize: 11, lineHeight: 16 },
  checkProgress: { color: C.muted, fontSize: 10, textAlign: "center", marginTop: 5, marginBottom: 9 },
  editSource: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", marginBottom: 12, paddingVertical: 5 },
  editSourceText: { color: C.green, fontSize: 12, fontWeight: "700" },
  reviewCard: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 15, padding: 11, marginBottom: 9, gap: 7 },
  csvReviewCard: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 9, marginBottom: 7, gap: 5 },
  csvCardActions: { flexDirection: "row", alignItems: "center", gap: 7 },
  csvPersian: { color: C.green, fontSize: 15, textAlign: "right" },
  csvPairText: { paddingVertical: 2, gap: 1 },
  csvDari: { color: C.ink, fontFamily: "serif", fontSize: 17 },
  csvEnglish: { color: C.muted, fontSize: 12 },
  csvNote: { color: C.muted, fontSize: 10, lineHeight: 14 },
  checkBadge: { borderRadius: 9, paddingHorizontal: 8, paddingVertical: 5, marginTop: 2 },
  checkMatch: { backgroundColor: C.mint },
  checkReview: { backgroundColor: C.pale },
  checkMismatch: { backgroundColor: C.peach },
  checkBadgeText: { color: C.ink, fontSize: 10, lineHeight: 14 },
  suggestionButton: { alignSelf: "flex-start", paddingVertical: 4 },
  suggestionText: { color: C.green, fontSize: 11, fontWeight: "700" },
  csvEditFields: { gap: 7, marginTop: 4 },
  reviewHeader: { minHeight: 27, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rowTitleWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowIndex: { color: C.muted, fontSize: 11, fontWeight: "700" },
  formLabel: { color: C.green, fontSize: 11, fontWeight: "700" },
  removeRow: { flexDirection: "row", alignItems: "center", gap: 2, paddingHorizontal: 5, paddingVertical: 4 },
  removeRowText: { color: C.muted, fontSize: 10 },
  reviewInput: { minHeight: 39, paddingVertical: 8, fontSize: 14, borderRadius: 10 },
  persianInput: { textAlign: "right" },
  dariInput: { fontFamily: "serif" },
  saveDock: { borderTopWidth: 1, borderTopColor: C.line, paddingTop: 11, paddingBottom: 4, backgroundColor: C.paper },
  saveHint: { textAlign: "center", color: C.muted, fontSize: 10, marginTop: 7 },
});
