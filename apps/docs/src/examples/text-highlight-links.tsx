import { TextHighlight } from "glowyx-ui";

const letters = [
  { title: "What the tide left behind", date: "12 May" },
  { title: "A week without the radio", date: "3 May" },
  { title: "Learning to read clouds", date: "21 April" },
];

export default function TextHighlightLinks() {
  return (
    <ul className="grid gap-1 text-lg">
      {letters.map(({ title, date }) => (
        <li key={title}>
          <a
            href="#letters"
            className="flex flex-wrap items-baseline gap-x-4 rounded-md px-2 py-1.5 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            {/* It answers to the whole link, and to the Tab key as well. */}
            <span className="font-medium">
              <TextHighlight trigger="hover" tone="cobalt" duration={0.3}>
                {title}
              </TextHighlight>
            </span>
            <span className="text-muted-foreground text-sm">{date}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
