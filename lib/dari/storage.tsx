import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { INITIAL_APP_DATA, localDateKey, type AppData, type ConversationPrompt, type Word, type WordCategory } from "./types";

const STORAGE_KEY = "dot-dari.local.v1";

type WordDraft = { dari: string; english: string; category: WordCategory; persianScript?: string; conjugationGroup?: string; formLabel?: string; notes?: string };
type ConversationDraft = Omit<ConversationPrompt, "id" | "addedAt">;
type DariStore = {
  data: AppData;
  ready: boolean;
  storageError: boolean;
  addWords: (drafts: WordDraft[]) => Word[];
  addConversationPrompt: (draft: ConversationDraft) => ConversationPrompt;
  removeConversationPrompt: (id: string) => void;
  updateWord: (id: string, draft: WordDraft) => void;
  removeWord: (id: string) => void;
  recordAnswer: (wordId: string, correct: boolean) => void;
  recordGeneralAnswer: (correct: boolean) => void;
  recordSession: () => void;
  setSpeechEnabled: (enabled: boolean) => void;
  setSpeechLocale: (locale: "prs-AF" | "fa-AF") => void;
};

const StoreContext = createContext<DariStore | null>(null);

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function wordKey(word: Pick<WordDraft, "dari" | "english">) {
  return `${word.dari.trim().toLocaleLowerCase()}::${word.english.trim().toLocaleLowerCase()}`;
}

function parseSavedData(raw: string | null): AppData {
  if (!raw) return INITIAL_APP_DATA;
  try {
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      ...INITIAL_APP_DATA,
      ...parsed,
      words: Array.isArray(parsed.words) ? parsed.words : [],
      conversationPrompts: Array.isArray(parsed.conversationPrompts) ? parsed.conversationPrompts : [],
      speechLocale: parsed.speechLocale === "fa-AF" ? "fa-AF" : "prs-AF",
    };
  } catch {
    return INITIAL_APP_DATA;
  }
}

export function DariStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(INITIAL_APP_DATA);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const dataRef = useRef(data);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        const saved = parseSavedData(raw);
        dataRef.current = saved;
        setData(saved);
      })
      .catch(() => {
        if (active) setStorageError(true);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const commit = useCallback((transform: (current: AppData) => AppData) => {
    const next = transform(dataRef.current);
    dataRef.current = next;
    setData(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => setStorageError(true));
  }, []);

  const addWords = useCallback((drafts: WordDraft[]) => {
    const currentKeys = new Set(dataRef.current.words.map(wordKey));
    const added: Word[] = [];
    for (const draft of drafts) {
      const dari = draft.dari.trim();
      const english = draft.english.trim();
      if (!dari || !english) continue;
      const key = wordKey({ dari, english });
      if (currentKeys.has(key)) continue;
      currentKeys.add(key);
      added.push({
        id: newId(), dari, english, category: draft.category,
        ...(draft.persianScript?.trim() ? { persianScript: draft.persianScript.trim() } : {}),
        ...(draft.conjugationGroup ? { conjugationGroup: draft.conjugationGroup } : {}),
        ...(draft.formLabel?.trim() ? { formLabel: draft.formLabel.trim() } : {}),
        ...(draft.notes?.trim() ? { notes: draft.notes.trim() } : {}),
        addedAt: Date.now(), attempts: 0, correct: 0,
      });
    }
    if (added.length) commit((current) => ({ ...current, words: [...current.words, ...added] }));
    return added;
  }, [commit]);

  const updateWord = useCallback((id: string, draft: WordDraft) => {
    commit((current) => ({
      ...current,
      words: current.words.map((word) => word.id === id ? {
        ...word,
        ...draft,
        dari: draft.dari.trim(),
        english: draft.english.trim(),
        persianScript: draft.persianScript?.trim() || undefined,
        notes: draft.notes?.trim() || undefined,
      } : word),
    }));
  }, [commit]);

  const addConversationPrompt = useCallback((draft: ConversationDraft) => {
    const prompt: ConversationPrompt = { ...draft, id: newId(), addedAt: Date.now() };
    commit((current) => ({ ...current, conversationPrompts: [...current.conversationPrompts, prompt] }));
    return prompt;
  }, [commit]);

  const removeConversationPrompt = useCallback((id: string) => {
    commit((current) => ({ ...current, conversationPrompts: current.conversationPrompts.filter((prompt) => prompt.id !== id) }));
  }, [commit]);

  const removeWord = useCallback((id: string) => {
    commit((current) => ({ ...current, words: current.words.filter((word) => word.id !== id) }));
  }, [commit]);

  const recordAnswer = useCallback((wordId: string, correct: boolean) => {
    const today = localDateKey();
    commit((current) => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayKey = localDateKey(yesterday);
      const isFirstToday = current.lastStudyDate !== today;
      return {
        ...current,
        totalAnswers: current.totalAnswers + 1,
        totalCorrect: current.totalCorrect + (correct ? 1 : 0),
        lastStudyDate: today,
        streak: isFirstToday ? (current.lastStudyDate === yesterdayKey ? current.streak + 1 : 1) : current.streak,
        words: current.words.map((word) => word.id === wordId
          ? { ...word, attempts: word.attempts + 1, correct: word.correct + (correct ? 1 : 0), lastReviewedAt: Date.now() }
          : word),
      };
    });
  }, [commit]);

  const recordGeneralAnswer = useCallback((correct: boolean) => {
    const today = localDateKey();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = localDateKey(yesterday);
    commit((current) => ({
      ...current,
      totalAnswers: current.totalAnswers + 1,
      totalCorrect: current.totalCorrect + (correct ? 1 : 0),
      streak: current.lastStudyDate !== today ? (current.lastStudyDate === yesterdayKey ? current.streak + 1 : 1) : current.streak,
      lastStudyDate: today,
    }));
  }, [commit]);

  const recordSession = useCallback(() => {
    commit((current) => ({ ...current, sessions: current.sessions + 1 }));
  }, [commit]);
  const setSpeechEnabled = useCallback((enabled: boolean) => commit((current) => ({ ...current, speechEnabled: enabled })), [commit]);
  const setSpeechLocale = useCallback((locale: "prs-AF" | "fa-AF") => commit((current) => ({ ...current, speechLocale: locale })), [commit]);

  const value = useMemo<DariStore>(() => ({
    data, ready, storageError, addWords, addConversationPrompt, removeConversationPrompt, updateWord, removeWord, recordAnswer, recordGeneralAnswer, recordSession, setSpeechEnabled, setSpeechLocale,
  }), [data, ready, storageError, addWords, addConversationPrompt, removeConversationPrompt, updateWord, removeWord, recordAnswer, recordGeneralAnswer, recordSession, setSpeechEnabled, setSpeechLocale]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useDariStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useDariStore must be used inside DariStoreProvider");
  return store;
}
