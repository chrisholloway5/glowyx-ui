import { Heading, Link, Text } from "glowyx-ui";

const guides = [
  { id: "first-row", title: "Sowing the first row", text: "What to plant while nights are cold." },
  { id: "watering", title: "Watering before a dry week", text: "How deep is deep enough." },
];

export default function HeadingAsALink() {
  return (
    <div className="grid w-full max-w-md gap-6">
      {guides.map(({ id, title, text }) => (
        <article key={id} className="grid gap-1">
          <Heading level={3} size="title-sm">
            <Link href={`#${id}`} variant="plain" className="hover:underline">
              {title}
            </Link>
          </Heading>
          <Text size="body-sm" tone="muted">
            {text}
          </Text>
        </article>
      ))}
    </div>
  );
}
