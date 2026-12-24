import { TextHighlight } from "glowyx-ui";

export default function TextHighlightThreeInTurn() {
  return (
    <p className="max-w-prose text-lg leading-relaxed">
      Soak the beans <TextHighlight>overnight</TextHighlight>, cook them{" "}
      <TextHighlight order={1}>without salt</TextHighlight>, and leave them in their water{" "}
      <TextHighlight order={2}>until they are cold</TextHighlight>. They stay whole and soft that
      way.
    </p>
  );
}
