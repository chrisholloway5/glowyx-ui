import { FootnoteList, FootnoteRef, Footnotes, Text } from "glowyx-ui";

// As a CMS might keep them, beside the text.
const notes = [
  { id: "weight", content: "Weighed after drying, with the shell." },
  { id: "year", content: "From the harvest in March to the one a year later." },
];

export default function FootnotesFromData() {
  return (
    <Footnotes notes={notes} preview="none">
      <div className="grid w-full max-w-lg gap-4">
        <Text>
          One tree gives 30 kilos of nuts
          <FootnoteRef id="weight" /> a year
          <FootnoteRef id="year" />, and needs eight years until it gives the first.
        </Text>
        <FootnoteList headingLevel={3} />
      </div>
    </Footnotes>
  );
}
