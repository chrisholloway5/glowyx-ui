import { ContactLog } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/contact-log.ts";

export default function ContactLogVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <ContactLog
      size={size}
      kinds={[{ id: "call", label: "Call" }]}
      locale="en-US"
      onSave={() => {}}
    />
  );
}
