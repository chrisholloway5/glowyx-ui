import { Blockquote, BlockquoteSource, BlockquoteText } from "glowyx-ui";

export default function BlockquoteWithSource() {
  return (
    <Blockquote className="max-w-lg">
      <BlockquoteText>
        One cannot think well, love well, sleep well, if one has not dined well.
      </BlockquoteText>
      <BlockquoteSource>
        Virginia Woolf, <cite>A Room of One's Own</cite>
      </BlockquoteSource>
    </Blockquote>
  );
}
