import { MoodFaceIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type moodFaceIcon from "../content/items/mood-face-icon.ts";

export default function MoodFaceIconVariant({
  mood,
  ...props
}: CombinationOf<typeof moodFaceIcon>) {
  return <MoodFaceIcon value={Number(mood)} min={1} max={5} {...props} />;
}
