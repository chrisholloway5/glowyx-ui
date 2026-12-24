import { Card, CardContent, ScrollRow, ScrollRowItem, ScrollRowViewport } from "glowyx-ui";

const notes = [
  { text: "The parcel came on a Sunday. On a Sunday!", name: "Ida, who ordered a lamp" },
  {
    text: "One leg was short. Two days later I had a new one, and a card to say sorry.",
    name: "Tomasz, table",
  },
  { text: "It looks like the picture. That is rarer than you think.", name: "Noor, armchair" },
  {
    text: "My father has had his for thirty years. I hope mine will bore my children too.",
    name: "Ellis, bookcase",
  },
  { text: "Four screws, no swearing.", name: "Wen, shelf" },
];

export default function ScrollRowHeader() {
  return (
    <ScrollRow
      label="What people wrote to us"
      headingLevel={3}
      arrows="header"
      itemWidth={64}
      snap="start"
      className="w-full max-w-3xl"
    >
      <ScrollRowViewport>
        {notes.map(({ text, name }) => (
          <ScrollRowItem key={name} className="flex">
            <Card className="w-full">
              <CardContent
                render={<figure />}
                className="flex h-full flex-col justify-between gap-6"
              >
                <blockquote>{text}</blockquote>
                <figcaption className="text-muted-foreground text-sm">{name}</figcaption>
              </CardContent>
            </Card>
          </ScrollRowItem>
        ))}
      </ScrollRowViewport>
    </ScrollRow>
  );
}
