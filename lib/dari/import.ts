import { Platform } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";

import { extractPdfText } from "./pdf-extractor";
import { recognizeImageText } from "./ocr";
import { parsePastedWords } from "./parse";
import { CATEGORIES, type ImportCandidate } from "./types";

export type PickedWordSheet = { uri: string; name: string; kind: "pdf" | "image" };
export { parsePastedWords, parseWordSuggestions } from "./parse";
export const importCategories = CATEGORIES;

export async function pickPdf(): Promise<PickedWordSheet | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/pdf",
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets[0]) return null;
  const file = result.assets[0];
  return { uri: file.uri, name: file.name, kind: "pdf" };
}

export async function pickScreenshot(): Promise<PickedWordSheet | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 1,
  });
  if (result.canceled || !result.assets[0]) return null;
  const image = result.assets[0];
  return { uri: image.uri, name: image.fileName ?? "word-sheet-image", kind: "image" };
}

export async function extractWordSheetText(file: PickedWordSheet): Promise<string> {
  if (file.kind === "image") {
    if (Platform.OS === "web") {
      throw new Error("Screenshot recognition is available in the Android app. You can also paste the text into the import review.");
    }
    return recognizeImageText(file.uri);
  }
  return extractPdfText(file.uri);
}
