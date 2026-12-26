import { FootnoteList, FootnoteRef, Footnotes, Text } from "glowyx-ui";

export default function FootnotesSymbols() {
  return (
    <Footnotes marks="symbols">
      <div className="grid w-full max-w-sm gap-4">
        <div className="flex items-baseline justify-between gap-4 rounded-xl border border-border p-4">
          <Text weight="medium">
            Studio
            <FootnoteRef id="studio">For up to five people.</FootnoteRef>
          </Text>
          <Text>
            19 € a month
            <FootnoteRef id="price">Without VAT, and paid for a year.</FootnoteRef>
          </Text>
        </div>
        <FootnoteList title={null} aria-label="Conditions" className="border-0 pt-0" />
      </div>
    </Footnotes>
  );
}
