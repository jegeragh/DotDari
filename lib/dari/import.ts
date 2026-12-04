import { Platform } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";

import { recognizeImageText } from "./ocr";
import { parsePastedWords } from "./parse";
import { CATEGORIES, type ImportCandidate } from "./types";

export type PickedWordSheet = { uri: string; name: string; kind: "pdf" | "image" };
export { parsePastedWords, parseWordSuggestions } from "./parse";
export const importCategories = CATEGORIES;

export async function pickPdf(): Promise<PickedWordSheet | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true, multiple: false });
  if (result.canceled || !result.assets[0]) return null;
  const file = result.assets[0];
  return { uri: file.uri, name: file.name, kind: "pdf" };
}

export async function pickScreenshot(): Promise<PickedWordSheet | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: false, quality: 1 });
  if (result.canceled || !result.assets[0]) return null;
  const image = result.assets[0];
  return { uri: image.uri, name: image.fileName ?? "word-sheet-image", kind: "image" };
}

function decodeBase64(base64: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const output = new Uint8Array(Math.floor(base64.length * 3 / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0));
  let accumulator = 0;
  let bits = 0;
  let offset = 0;
  for (const character of base64) {
    if (character === "=") break;
    const value = alphabet.indexOf(character);
    if (value < 0) continue;
    accumulator = (accumulator << 6) | value;
    bits += 6;
    if (bits >= 8) { bits -= 8; output[offset++] = (accumulator >> bits) & 0xff; }
  }
  return output;
}

async function extractPdfText(uri: string): Promise<string> {
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const bytes = decodeBase64(base64);
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // This parses the selected local file only; extracted text is never sent to a service.
  const loadingTask = pdfjs.getDocument({ data: bytes, useSystemFonts: true, disableFontFace: true, verbosity: 0 });
  try {
    const document = await loadingTask.promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => "str" in item ? item.str : "").join(" "));
    }
    return pages.join("\n");
  } finally { await loadingTask.destroy(); }
}

export async function extractWordSheetText(file: PickedWordSheet): Promise<string> {
  if (file.kind === "image") {
    if (Platform.OS === "web") throw new Error("Screenshot recognition is available in the Android app. You can also paste the text into the import review.");
    return recognizeImageText(file.uri);
  }
  return extractPdfText(file.uri);
}
