import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { ActionButton, C, DotMark, Eyebrow, IconButton, ModalSurface, Pill, textStyles } from "@/components/dari/ui";
import { buildOddOne, buildResponseRound, buildRound, GAME_MODES } from "@/lib/dari/games";
import { useDariStore } from "@/lib/dari/storage";
import type { ConversationPrompt, GameMode, Question, Word } from "@/lib/dari/types";

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function normalize(value: string) {
  return value.toLocaleLowerCase().trim().replace(/[.,!?;:’'"-]/g, "").replace(/\s+/g, " ");
}

function sameSpelling(a: string, b: string) {
  return normalize(a).replace(/\s/g, "") === normalize(b).replace(/\s/g, "");
}

type MatchCard = { id: string; wordId: string; face: "dari" | "english"; value: string };

function makeMatchCards(words: Word[], count: number, memory = false): MatchCard[] {
  const selected = shuffle(words).slice(0, Math.min(Math.max(count, 2), words.length));
  return shuffle(selected.flatMap((word) => [
    { id: `${word.id}-d`, wordId: word.id, face: "dari" as const, value: word.dari },
    { id: `${word.id}-e`, wordId: word.id, face: "english" as const, value: word.english },
  ]));
}

export function GameSession({ mode, words, conversationPrompts, onClose }: { mode: GameMode; words: Word[]; conversationPrompts: ConversationPrompt[]; onClose: () => void }) {
  const definition = GAME_MODES.find((item) => item.id === mode)!;
  const { data, recordAnswer, recordGeneralAnswer, recordSession } = useDariStore();
  const [questions] = useState(() => mode === "response-choice" ? [] : buildRound(mode, words, mode === "speed-ladder" ? 30 : 6));
  const [responseQuestions] = useState(() => buildResponseRound(conversationPrompts, 6));
  const [oddRounds] = useState(() => Array.from({ length: 6 }, () => buildOddOne(words)).filter(Boolean));
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [graded, setGraded] = useState<boolean | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [tileAnswer, setTileAnswer] = useState<string[]>([]);
  const [tileUsed, setTileUsed] = useState<number[]>([]);
  const [firstMatch, setFirstMatch] = useState<MatchCard | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [memoryFlips, setMemoryFlips] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(45);
  const [speechError, setSpeechError] = useState(false);
  const lockRef = useRef(false);
  const matchCards = useMemo(() => mode === "pair-match" ? makeMatchCards(words, 4) : [], [mode, words]);
  const memoryCards = useMemo(() => mode === "memory-grid" ? makeMatchCards(words, 4, true) : [], [mode, words]);
  const question = questions[index] as Question | undefined;
  const responseQuestion = responseQuestions[index];
  const oddQuestion = oddRounds[index % Math.max(oddRounds.length, 1)];
  const total = mode === "pair-match" ? matchCards.length / 2 : mode === "memory-grid" ? memoryCards.length / 2 : mode === "speed-ladder" ? 45 : mode === "response-choice" ? responseQuestions.length : questions.length;

  useEffect(() => { recordSession(); }, [recordSession]);
  useEffect(() => {
    if (mode !== "speed-ladder" || finished) return;
    const timer = setInterval(() => setSeconds((current) => {
      if (current <= 1) { clearInterval(timer); setFinished(true); return 0; }
      return current - 1;
    }), 1000);
    return () => clearInterval(timer);
  }, [mode, finished]);

  function nextQuestion() {
    if (mode === "speed-ladder") {
      setIndex((current) => current + 1);
    } else if (index + 1 >= (mode === "response-choice" ? responseQuestions.length : questions.length)) {
      setFinished(true);
    } else {
      setIndex((current) => current + 1);
    }
    setAnswer(""); setPicked(null); setGraded(null); setRevealed(false); setTileAnswer([]); setTileUsed([]); setSpeechError(false);
  }

  function grade(correct: boolean, word = question?.word) {
    if (!word || graded !== null) return;
    setGraded(correct);
    recordAnswer(word.id, correct);
    if (correct) setScore((current) => current + 1);
    if (mode === "speed-ladder") {
      setTimeout(() => {
        if (seconds > 0) nextQuestion();
      }, 400);
    }
  }

  function checkTyped() {
    if (!question || graded !== null) return;
    grade(sameSpelling(answer, question.answer));
  }

  function pickChoice(value: string, correctAnswer = question?.answer) {
    if (!question || graded !== null) return;
    setPicked(value);
    grade(normalize(value) === normalize(correctAnswer ?? ""));
  }

  function pickResponse(value: string) {
    if (graded !== null || !responseQuestion) return;
    const correct = value === responseQuestion.answer;
    setPicked(value);
    setGraded(correct);
    recordGeneralAnswer(correct);
    if (correct) setScore((current) => current + 1);
  }

  async function sayDari() {
    if (!question) return;
    setSpeechError(false);
    try {
      await Speech.stop();
      await Speech.speak(question.word.dari, { language: data.speechLocale, rate: 0.82, pitch: 1 });
    } catch {
      setSpeechError(true);
    }
  }

  function selectTile(tile: string, tileIndex: number) {
    if (graded !== null || tileUsed.includes(tileIndex) || !question) return;
    const next = [...tileAnswer, tile];
    setTileAnswer(next);
    setTileUsed([...tileUsed, tileIndex]);
    const compact = next.join("");
    const target = question.word.dari.replace(/\s/g, "");
    if (compact.length === target.length) grade(sameSpelling(compact, target));
  }

  function tapPair(card: MatchCard) {
    if (matchedIds.includes(card.wordId) || wrongIds.includes(card.wordId)) return;
    if (!firstMatch) { setFirstMatch(card); return; }
    if (firstMatch.id === card.id) { setFirstMatch(null); return; }
    if (firstMatch.wordId === card.wordId && firstMatch.face !== card.face) {
      setMatchedIds((current) => [...current, card.wordId]);
      recordAnswer(card.wordId, true); setScore((current) => current + 1); setFirstMatch(null);
      if (matchedIds.length + 1 >= matchCards.length / 2) setFinished(true);
    } else {
      setWrongIds([firstMatch.wordId, card.wordId]);
      recordAnswer(card.wordId, false); setFirstMatch(null);
      setTimeout(() => setWrongIds([]), 650);
    }
  }

  function tapMemory(indexToFlip: number) {
    if (memoryFlips.includes(indexToFlip) || memoryFlips.length >= 2) return;
    const next = [...memoryFlips, indexToFlip];
    setMemoryFlips(next);
    if (next.length === 2) {
      const [first, second] = next.map((cardIndex) => memoryCards[cardIndex]);
      if (first.wordId === second.wordId && first.face !== second.face) {
        setMatchedIds((current) => [...current, first.wordId]);
        recordAnswer(second.wordId, true); setScore((current) => current + 1);
        setTimeout(() => {
          setMemoryFlips([]);
          if (matchedIds.length + 1 >= memoryCards.length / 2) setFinished(true);
        }, 450);
      } else {
        recordAnswer(second.wordId, false);
        setTimeout(() => setMemoryFlips([]), 850);
      }
    }
  }

  const activePrompt = mode === "odd-one-out" && oddQuestion ? `Three are ${oddQuestion.category}. Which is from another shelf?` : question?.prompt ?? "Your next word is ready.";
  const alreadyAnswered = graded !== null;
  const choices = mode === "odd-one-out" && oddQuestion ? oddQuestion.words.map((word) => word.dari) : question?.choices ?? [];
  const oddCorrect = oddQuestion?.outsider.dari;
  const oddMode = mode === "odd-one-out";

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <ModalSurface>
        <View style={styles.modalHeader}>
          <IconButton icon="close" onPress={onClose} accessibilityLabel="Close practice" />
          <View style={{ alignItems: "center", flex: 1 }}><Eyebrow>{definition.name.toUpperCase()}</Eyebrow><Text style={styles.progressLabel}>{mode === "speed-ladder" ? `${seconds}s left` : `${Math.min(index + 1, total)} of ${total}`}</Text></View>
          <View style={styles.scorePill}><Text style={styles.scoreText}>{score} right</Text></View>
        </View>
        {finished ? (
          <View style={styles.finishView}>
            <View style={styles.finishMark}><DotMark size={42} /></View>
            <Eyebrow style={{ marginTop: 24 }}>{mode === "speed-ladder" ? "TIME WELL SPENT" : "ROUND COMPLETE"}</Eyebrow>
            <Text style={styles.finishTitle}>You brought {score} {score === 1 ? "word" : "words"} back.</Text>
            <Text style={[textStyles.muted, { textAlign: "center", maxWidth: 280, marginTop: 8 }]}>Every look, match and attempt helps your own words settle in.</Text>
            <ActionButton label="Back to ways to play" onPress={onClose} icon="arrow-back" style={{ marginTop: 30, alignSelf: "stretch" }} />
          </View>
        ) : mode === "response-choice" ? (
          <ScrollView contentContainerStyle={styles.sessionScroll}>
            <Eyebrow>DARI QUESTION · CHOOSE A REPLY</Eyebrow>
            <Text style={styles.gameHeadline}>Say something back.</Text>
            <View style={styles.promptCard}>
              <Text style={[styles.promptText, styles.dariPrompt]}>{responseQuestion?.prompt}</Text>
              {responseQuestion?.englishHint ? <Text style={styles.promptHint}>{responseQuestion.englishHint}</Text> : null}
            </View>
            <View style={styles.answerArea}>
              {responseQuestion?.choices.map((choice, i) => {
                const isCorrect = choice === responseQuestion.answer;
                const selected = picked === choice;
                return <Pressable key={`${responseQuestion.id}-${i}`} disabled={alreadyAnswered} onPress={() => pickResponse(choice)} style={[styles.choiceButton, selected && isCorrect && styles.correctChoice, selected && !isCorrect && styles.incorrectChoice, alreadyAnswered && isCorrect && styles.correctChoice]}>
                  <Text style={[styles.choiceText, isCorrect && alreadyAnswered && { color: C.green }]}>{choice}</Text>
                  {alreadyAnswered && isCorrect ? <Ionicons name="checkmark-circle" size={20} color={C.green} /> : <Text style={styles.choiceIndex}>{String.fromCharCode(65 + i)}</Text>}
                </Pressable>;
              })}
              {alreadyAnswered ? <Feedback correct={Boolean(graded)} answer={responseQuestion?.answer ?? ""} /> : null}
              {alreadyAnswered ? <ActionButton label={index + 1 >= responseQuestions.length ? "See your round" : "Next question"} onPress={nextQuestion} icon="arrow-forward" style={{ marginTop: 5 }} /> : null}
            </View>
          </ScrollView>
        ) : mode === "pair-match" ? (
          <ScrollView contentContainerStyle={styles.sessionScroll}>
            <Eyebrow>MAKE THE PAIRS</Eyebrow><Text style={styles.gameHeadline}>Your words, together.</Text><Text style={styles.gameSub}>Tap a Franco Dari word, then its English meaning.</Text>
            <View style={styles.matchGrid}>{matchCards.map((card) => {
              const matched = matchedIds.includes(card.wordId); const wrong = wrongIds.includes(card.wordId); const selected = firstMatch?.id === card.id;
              return <Pressable key={card.id} onPress={() => tapPair(card)} style={[styles.matchCard, selected && styles.selectedTile, matched && styles.matchedTile, wrong && styles.wrongTile]}>
                <Text style={[styles.matchValue, card.face === "dari" && styles.dariFace]}>{matched ? "✓" : card.value}</Text>
                <Text style={styles.matchFace}>{card.face === "dari" ? "DARI" : "ENGLISH"}</Text>
              </Pressable>;
            })}</View>
            <Text style={styles.helperLine}>{matchedIds.length} / {matchCards.length / 2} pairs found</Text>
          </ScrollView>
        ) : mode === "memory-grid" ? (
          <ScrollView contentContainerStyle={styles.sessionScroll}>
            <Eyebrow>MEMORY GRID</Eyebrow><Text style={styles.gameHeadline}>Turn over a pair.</Text><Text style={styles.gameSub}>Remember where your word is hiding.</Text>
            <View style={styles.memoryGrid}>{memoryCards.map((card, cardIndex) => {
              const visible = memoryFlips.includes(cardIndex) || matchedIds.includes(card.wordId);
              return <Pressable key={card.id} onPress={() => tapMemory(cardIndex)} style={[styles.memoryCard, visible && styles.memoryVisible, matchedIds.includes(card.wordId) && styles.matchedTile]}>
                {visible ? <><Text style={[styles.matchValue, card.face === "dari" && styles.dariFace]}>{card.value}</Text><Text style={styles.matchFace}>{card.face === "dari" ? "DARI" : "ENGLISH"}</Text></> : <DotMark size={24} />}
              </Pressable>;
            })}</View>
            <Text style={styles.helperLine}>{matchedIds.length} / {memoryCards.length / 2} pairs found</Text>
          </ScrollView>
        ) : (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <ScrollView contentContainerStyle={styles.sessionScroll} keyboardShouldPersistTaps="handled">
              <Eyebrow>{mode === "letter-tiles" ? "DARI ONLY · FRANCO DARI" : question?.direction === "english-to-dari" ? "ENGLISH → FRANCO DARI" : "FRANCO DARI → ENGLISH"}</Eyebrow>
              <Text style={styles.gameHeadline}>{mode === "flashcards" ? "Pause. Then recall." : mode === "hear-it" ? "Listen closely." : mode === "letter-tiles" ? "Put the letters in place." : mode === "scene-cue" ? "A word for this moment." : mode === "odd-one-out" ? "Notice what changes." : mode === "speed-ladder" ? "A quick little climb." : "Bring the word back."}</Text>
              <View style={styles.promptCard}>
                {mode === "scene-cue" && question?.categoryCue ? <Text style={styles.sceneCue}>{question.categoryCue}</Text> : null}
                {mode === "hear-it" ? <Pressable onPress={sayDari} style={styles.listenButton}><Ionicons name="volume-high" size={25} color={C.green} /><Text style={styles.listenLabel}>Tap to hear the word</Text></Pressable> : null}
                {mode !== "hear-it" && mode !== "odd-one-out" ? <Text style={[styles.promptText, question?.direction === "dari-to-english" && styles.dariPrompt]}>{mode === "letter-tiles" ? question?.scrambled?.join("  ") : activePrompt}</Text> : null}
                {mode === "odd-one-out" ? <Text style={styles.promptText}>{activePrompt}</Text> : null}
                {question?.direction === "dari-to-english" && mode !== "hear-it" ? <Text style={styles.promptHint}>Say the meaning in English</Text> : null}
                {mode === "scene-cue" ? <Text style={styles.promptHint}>{question?.word.english}</Text> : null}
              </View>
              {mode === "flashcards" ? (
                <View style={styles.answerArea}>
                  {revealed ? <View style={styles.revealCard}><Eyebrow>YOUR WORD</Eyebrow><Text style={styles.answerText}>{question?.answer}</Text><Text style={styles.helperLine}>Did you remember it?</Text></View> : <ActionButton label="Reveal the other side" onPress={() => setRevealed(true)} icon="eye-outline" />}
                  {revealed ? <View style={styles.selfGradeRow}><Pressable onPress={() => grade(false)} style={[styles.gradeButton, styles.againButton]}><Ionicons name="refresh" size={18} color={C.red} /><Text style={[styles.gradeText, { color: C.red }]}>Again</Text></Pressable><Pressable onPress={() => grade(true)} style={[styles.gradeButton, styles.gotItButton]}><Ionicons name="checkmark" size={18} color={C.green} /><Text style={[styles.gradeText, { color: C.green }]}>Got it</Text></Pressable></View> : null}
                </View>
              ) : mode === "recall-type" ? (
                <View style={styles.answerArea}>
                  <TextInput value={answer} onChangeText={setAnswer} onSubmitEditing={checkTyped} returnKeyType="done" autoCapitalize="none" autoCorrect={false} placeholder="Type the matching word" placeholderTextColor="#9A9C96" style={styles.answerInput} editable={!alreadyAnswered} />
                  {alreadyAnswered ? <Feedback correct={Boolean(graded)} answer={question?.answer ?? ""} /> : <ActionButton label="Check word" onPress={checkTyped} disabled={!answer.trim()} icon="checkmark" />}
                </View>
              ) : mode === "letter-tiles" ? (
                <View style={styles.answerArea}>
                  <View style={styles.tileAnswer}>{tileAnswer.length ? tileAnswer.map((letter, i) => <Text key={`${i}-${letter}`} style={styles.answerLetter}>{letter}</Text>) : <Text style={styles.tilePlaceholder}>Tap letters to build the word</Text>}</View>
                  <View style={styles.tileTray}>{(question?.scrambled ?? []).map((tile, tileIndex) => <Pressable key={`${tileIndex}-${tile}`} disabled={alreadyAnswered || tileUsed.includes(tileIndex)} onPress={() => selectTile(tile, tileIndex)} style={[styles.letterTile, tileUsed.includes(tileIndex) && styles.tileUsed]}><Text style={styles.letterTileText}>{tile}</Text></Pressable>)}</View>
                  {alreadyAnswered ? <Feedback correct={Boolean(graded)} answer={question?.word.dari ?? ""} /> : <Pressable onPress={() => { setTileAnswer([]); setTileUsed([]); }} style={styles.clearTiles}><Text style={styles.linkText}>Clear and try again</Text></Pressable>}
                </View>
              ) : (
                <View style={styles.answerArea}>
                  {mode === "hear-it" && data.speechEnabled ? <Pressable onPress={sayDari} style={styles.replay}><Ionicons name="volume-high-outline" size={16} color={C.green} /><Text style={styles.replayText}>Play again</Text></Pressable> : null}
                  {speechError ? <Text style={styles.speechHint}>This phone’s Dari voice could not be started. You can still choose from the word bank.</Text> : null}
                  {choices.map((choice, i) => {
                    const isCorrect = mode === "odd-one-out" ? choice === oddCorrect : normalize(choice) === normalize(question?.answer ?? "");
                    const selected = picked === choice;
                    return <Pressable key={`${choice}-${i}`} disabled={alreadyAnswered} onPress={() => {
                      if (oddMode) {
                        setPicked(choice); const correct = choice === oddCorrect; setGraded(correct); const selectedWord = oddQuestion?.words.find((word) => word.dari === choice); if (selectedWord) recordAnswer(selectedWord.id, correct); if (correct) setScore((s) => s + 1);
                      } else pickChoice(choice);
                    }} style={[styles.choiceButton, selected && isCorrect && styles.correctChoice, selected && !isCorrect && styles.incorrectChoice, alreadyAnswered && isCorrect && styles.correctChoice]}>
                      <Text style={[styles.choiceText, isCorrect && alreadyAnswered && { color: C.green }]}>{choice}</Text>
                      {alreadyAnswered && isCorrect ? <Ionicons name="checkmark-circle" size={20} color={C.green} /> : <Text style={styles.choiceIndex}>{String.fromCharCode(65 + i)}</Text>}
                    </Pressable>;
                  })}
                  {alreadyAnswered ? <Feedback correct={Boolean(graded)} answer={oddMode ? (oddQuestion?.outsider.dari ?? "") : (question?.answer ?? "")} /> : null}
                </View>
              )}
              {alreadyAnswered && mode !== "speed-ladder" ? <ActionButton label={index + 1 >= questions.length ? "See your round" : "Next word"} onPress={nextQuestion} icon="arrow-forward" style={{ marginTop: 16 }} /> : null}
              {mode === "speed-ladder" && alreadyAnswered ? <Text style={styles.speedNote}>Keep going—the next word is coming.</Text> : null}
            </ScrollView>
          </KeyboardAvoidingView>
        )}
      </ModalSurface>
    </Modal>
  );
}

function Feedback({ correct, answer }: { correct: boolean; answer: string }) {
  return <View style={[styles.feedback, { backgroundColor: correct ? C.mint : C.peach }]}><Text style={[styles.feedbackTitle, { color: correct ? C.green : C.red }]}>{correct ? "Well held." : "The word is…"}</Text>{!correct ? <Text style={styles.feedbackAnswer}>{answer}</Text> : null}</View>;
}

const styles = StyleSheet.create({
  modalHeader: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: C.line },
  progressLabel: { fontSize: 11, color: C.muted, marginTop: 3 },
  scorePill: { minWidth: 62, height: 34, borderRadius: 18, paddingHorizontal: 10, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" },
  scoreText: { color: C.green, fontSize: 11, fontWeight: "700" },
  sessionScroll: { flexGrow: 1, paddingTop: 26, paddingBottom: 24 },
  gameHeadline: { color: C.ink, fontFamily: "serif", fontSize: 30, lineHeight: 36, letterSpacing: -0.5, marginTop: 9, marginBottom: 17 },
  gameSub: { color: C.muted, fontSize: 14, lineHeight: 20, marginTop: -8, marginBottom: 14 },
  promptCard: { minHeight: 152, borderRadius: 24, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, alignItems: "center", justifyContent: "center", paddingHorizontal: 22, paddingVertical: 25, marginTop: 4 },
  promptText: { color: C.ink, fontFamily: "serif", fontSize: 32, lineHeight: 39, textAlign: "center" },
  dariPrompt: { fontSize: 35, color: C.green },
  promptHint: { color: C.muted, fontSize: 12, marginTop: 9, textAlign: "center" },
  sceneCue: { color: C.green, fontSize: 12, fontWeight: "700", marginBottom: 9 },
  listenButton: { alignItems: "center", gap: 7 },
  listenLabel: { color: C.muted, fontSize: 13 },
  answerArea: { marginTop: 18, gap: 11 },
  revealCard: { backgroundColor: C.mint, borderRadius: 20, padding: 20, alignItems: "center", gap: 6 },
  answerText: { fontFamily: "serif", color: C.green, fontSize: 29, textAlign: "center", marginTop: 6 },
  selfGradeRow: { flexDirection: "row", gap: 10, marginTop: 1 },
  gradeButton: { flex: 1, minHeight: 52, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  againButton: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  gotItButton: { backgroundColor: C.mint },
  gradeText: { fontSize: 14, fontWeight: "700" },
  answerInput: { height: 56, borderWidth: 1, borderColor: C.line, borderRadius: 15, backgroundColor: C.white, paddingHorizontal: 16, fontSize: 16, color: C.ink },
  choiceButton: { minHeight: 55, borderRadius: 15, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, paddingHorizontal: 15, flexDirection: "row", gap: 12, justifyContent: "space-between", alignItems: "center" },
  choiceText: { color: C.ink, fontSize: 15, flex: 1 },
  choiceIndex: { color: C.muted, fontSize: 11, fontWeight: "700", width: 22, textAlign: "center" },
  correctChoice: { borderColor: C.green, backgroundColor: C.mint },
  incorrectChoice: { borderColor: "#DDA89A", backgroundColor: C.peach },
  feedback: { borderRadius: 14, padding: 13 },
  feedbackTitle: { fontWeight: "700", fontSize: 13 },
  feedbackAnswer: { color: C.ink, fontFamily: "serif", fontSize: 20, marginTop: 4 },
  tileAnswer: { minHeight: 52, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingBottom: 10 },
  answerLetter: { color: C.green, fontFamily: "serif", fontSize: 23, backgroundColor: C.mint, minWidth: 30, height: 38, borderRadius: 10, textAlign: "center", textAlignVertical: "center" },
  tilePlaceholder: { color: C.muted, fontSize: 13 },
  tileTray: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 9, paddingVertical: 9 },
  letterTile: { minWidth: 42, height: 46, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 13, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  letterTileText: { color: C.ink, fontFamily: "serif", fontSize: 21 },
  tileUsed: { opacity: 0.18 },
  clearTiles: { alignItems: "center", paddingVertical: 8 },
  linkText: { color: C.green, fontWeight: "700", fontSize: 13 },
  replay: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6, padding: 6 },
  replayText: { color: C.green, fontWeight: "700", fontSize: 12 },
  speechHint: { color: C.muted, fontSize: 12, textAlign: "center", lineHeight: 17 },
  speedNote: { color: C.muted, textAlign: "center", fontSize: 12, marginTop: 10 },
  matchGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "space-between", marginTop: 16 },
  matchCard: { width: "48%", minHeight: 103, borderRadius: 17, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", padding: 10, gap: 7 },
  matchValue: { color: C.ink, fontSize: 15, fontWeight: "600", textAlign: "center" },
  dariFace: { color: C.green, fontFamily: "serif", fontSize: 18 },
  matchFace: { color: C.muted, fontSize: 9, letterSpacing: 1.15, fontWeight: "700" },
  selectedTile: { borderColor: C.green, backgroundColor: C.mint },
  matchedTile: { borderColor: C.mint, backgroundColor: C.mint },
  wrongTile: { borderColor: "#DDA89A", backgroundColor: C.peach },
  helperLine: { color: C.muted, fontSize: 12, textAlign: "center", marginTop: 15 },
  memoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, justifyContent: "space-between", marginTop: 16 },
  memoryCard: { width: "23%", minHeight: 94, borderRadius: 15, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", padding: 5, gap: 5 },
  memoryVisible: { backgroundColor: C.mint, borderColor: C.green },
  finishView: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  finishMark: { width: 94, height: 94, borderRadius: 47, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" },
  finishTitle: { color: C.ink, fontFamily: "serif", fontSize: 32, lineHeight: 38, textAlign: "center", marginTop: 10 },
});
