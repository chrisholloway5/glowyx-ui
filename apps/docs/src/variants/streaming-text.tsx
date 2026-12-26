import { StreamingText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type streamingText from "../content/items/streaming-text.ts";

export default function StreamingTextVariant({
  caret,
  streaming,
}: CombinationOf<typeof streamingText>) {
  return (
    <StreamingText
      text={"The ferry leaves at ten past eight.\n\nBe there a quarter of an hour"}
      streaming={streaming === "streaming"}
      caret={caret === "none" ? false : caret}
      className="w-56 max-w-full text-sm leading-relaxed"
    />
  );
}
