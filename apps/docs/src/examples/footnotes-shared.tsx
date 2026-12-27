import { FootnoteList, FootnoteRef, Footnotes, Text } from "glowyx-ui";

export default function FootnotesShared() {
  return (
    <Footnotes marks="letters">
      <div className="grid w-full max-w-lg gap-4">
        <Text>
          A return ticket costs 14
          <FootnoteRef id="young">Half of it for everybody under 16.</FootnoteRef> and is good for a
          month.
        </Text>
        <Text>
          The night bus costs 6
          <FootnoteRef id="young" /> and takes no bicycles.
          <FootnoteRef id="bicycles">Folded ones travel free, in a bag.</FootnoteRef>
        </Text>
        <FootnoteList title="Good to know" headingLevel={3} />
      </div>
    </Footnotes>
  );
}
