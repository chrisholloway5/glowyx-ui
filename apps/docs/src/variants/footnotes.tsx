import { FootnoteList, FootnoteRef, Footnotes, Text } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type footnotes from "../content/items/footnotes.ts";

export default function FootnotesVariant(props: CombinationOf<typeof footnotes>) {
  return (
    <Footnotes {...props}>
      <div className="grid w-64 max-w-full gap-3">
        <Text>
          Open until ten
          <FootnoteRef id="ten">On Sundays until six.</FootnoteRef>, and free for members.
          <FootnoteRef id="members">Bring your card.</FootnoteRef>
        </Text>
        <FootnoteList title={null} aria-label="Conditions" />
      </div>
    </Footnotes>
  );
}
