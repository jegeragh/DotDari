import { extractText } from "expo-pdf-text-extract";

export async function extractPdfText(uri: string): Promise<string> {
  // PDF extraction uses native PDFBox/PDFKit on devices. This keeps PDF.js's
  // dynamic worker import out of the Hermes release bundle.
  return extractText(uri);
}
