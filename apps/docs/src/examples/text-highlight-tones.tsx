import { TextHighlight } from "glowyx-ui";

const notes = [
  { tone: "sun", name: "Sun", text: "for what the reader should take away" },
  { tone: "cobalt", name: "Cobalt", text: "for a word that is explained elsewhere" },
  { tone: "coral", name: "Coral", text: "for what is easily overlooked" },
  { tone: "success", name: "Success", text: "for what went well" },
  { tone: "neutral", name: "Neutral", text: "for a quiet page, or one in print" },
] as const;

export default function TextHighlightTones() {
  return (
    <ul className="space-y-3 text-lg">
      {notes.map(({ tone, name, text }, i) => (
        <li key={tone} className="text-muted-foreground">
          <TextHighlight tone={tone} order={i} duration={0.4}>
            {name}
          </TextHighlight>
          , {text}
        </li>
      ))}
    </ul>
  );
}
