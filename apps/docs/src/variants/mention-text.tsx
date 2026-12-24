import { MentionText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type mentionText from "../content/items/mention-text.ts";

const texts = {
  person: "Thanks @[Ada Moreau](user:12), it works.",
  topic: "Read more under #[Release notes](topic:4).",
  command: "Type /[remind](command:remind) to set a time.",
};

export default function MentionTextVariant({
  variant,
  content,
}: CombinationOf<typeof mentionText>) {
  return <MentionText variant={variant} value={texts[content]} className="text-sm" />;
}
