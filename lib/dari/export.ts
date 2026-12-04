import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { makeWordsCsv } from "./csv";
import type { Word } from "./types";

export { makeWordsCsv } from "./csv";

export async function shareWordsCsv(words: Word[]) {
  const csv = makeWordsCsv(words);
  if (Platform.OS === "web") {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "dot-dari-word-bank.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    return;
  }
  const uri = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}dot-dari-word-bank.csv`;
  await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "text/csv", dialogTitle: "Export your Dot Dari word bank" });
  else throw new Error("Sharing is not available on this device.");
}
