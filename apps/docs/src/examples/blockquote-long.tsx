import { Blockquote, BlockquoteSource, BlockquoteText } from "glowyx-ui";

export default function BlockquoteLong() {
  return (
    <Blockquote className="max-w-prose">
      <BlockquoteText quoteMarks>
        <p>
          The lamp was lit at four, an hour before the time, because the fog had come in from the
          west and we could hear a boat that we could not see.
        </p>
        <p>
          We rang the bell by hand until midnight. Nobody answered, but the engine kept to the deep
          side of the channel, so we think that we were heard.
        </p>
        <p>In the morning there was a crate of oranges on the landing, and no note.</p>
      </BlockquoteText>
      <BlockquoteSource>Station log of a lighthouse, 9 November</BlockquoteSource>
    </Blockquote>
  );
}
