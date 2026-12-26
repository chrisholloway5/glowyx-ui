import { AnchorHeading, headingId, TableOfContents, Text } from "glowyx-ui";

const parts = [
  { title: "Before you call", text: "Have your meter number at hand. It is on the first page." },
  { title: "Read the meter", text: "Only the black figures count, from left to right." },
  { title: "If the numbers look wrong", text: "Send us a photo. We answer within two days." },
];

export default function HeadingAnchorDocsPage() {
  return (
    <div className="flex w-full max-w-2xl items-start gap-8">
      <article className="grid flex-1 gap-2">
        {parts.map(({ title, text }) => (
          <section key={title} className="mb-4 grid gap-1">
            <AnchorHeading level={3} action="go">
              {title}
            </AnchorHeading>
            <Text tone="muted">{text}</Text>
          </section>
        ))}
      </article>
      <TableOfContents
        items={parts.map(({ title }) => ({ id: headingId(title), label: title, level: 3 }))}
        phone="hidden"
        wideFrom="md"
        size="sm"
        className="w-48 shrink-0"
      />
    </div>
  );
}
