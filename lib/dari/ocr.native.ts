import TextRecognition from "@react-native-ml-kit/text-recognition";

export async function recognizeImageText(uri: string): Promise<string> {
  const result = await TextRecognition.recognize(uri);
  return result.text ?? result.blocks?.map((block) => block.text).join("\n") ?? "";
}
