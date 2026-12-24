import { NumberText, type NumberTextProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type numberText from "../content/items/number-text.ts";

const styles: Record<CombinationOf<typeof numberText>["style"], NumberTextProps> = {
  plain: { value: 1284000 },
  compact: { value: 1284000, compact: true },
  percent: { value: 0.42, percent: true },
  unit: { value: 12, unit: "kilometer" },
  bytes: { value: 12440000, bytes: "decimal" },
};

export default function NumberTextVariant({ style, signed }: CombinationOf<typeof numberText>) {
  return <NumberText {...styles[style]} signed={signed} locale="en-US" />;
}
