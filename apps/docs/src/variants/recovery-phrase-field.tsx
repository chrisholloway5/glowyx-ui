import { RecoveryPhraseField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/recovery-phrase-field.ts";

export default function RecoveryPhraseFieldVariant({ size }: CombinationOf<typeof entry>) {
  return <RecoveryPhraseField size={size} length={3} defaultValue={["apple", "bread", "cabin"]} />;
}
