import { Heading, Text } from "glowyx-ui";

export default function HeadingLongWords() {
  return (
    <div
      lang="de"
      className="grid w-64 max-w-full gap-2 rounded-xl border border-border bg-card p-5"
    >
      <Heading level={3} size="title-lg">
        Datenschutzgrundverordnung und Barrierefreiheitsstärkungsgesetz
      </Heading>
      <Text size="body-sm" tone="muted">
        Was für kleine Vereine gilt
      </Text>
    </div>
  );
}
