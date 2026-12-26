import { Blockquote, BlockquoteSource, BlockquoteText, Heading, Text } from "glowyx-ui";

export default function BlockquoteEpigraph() {
  return (
    <article className="grid w-full max-w-prose gap-6">
      <Blockquote variant="epigraph">
        <BlockquoteText>
          There is no Frigate like a Book
          <br />
          To take us Lands away
        </BlockquoteText>
        <BlockquoteSource>Emily Dickinson</BlockquoteSource>
      </Blockquote>
      <Heading level={3} size="title-lg">
        1. The reading room
      </Heading>
      <Text>
        It had eleven chairs and one good lamp, and whoever came first sat under it until the
        building closed.
      </Text>
    </article>
  );
}
