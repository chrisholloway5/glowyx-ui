import { TextHighlight } from "glowyx-ui";

export default function TextHighlightLongPhrase() {
  return (
    <blockquote className="max-w-xs text-xl leading-relaxed">
      “I came for an afternoon.{" "}
      <TextHighlight tone="coral">
        Nobody asked me what I do, somebody handed me a cup of tea, and at midnight we were still
        singing.
      </TextHighlight>{" "}
      I have been a member ever since.”
    </blockquote>
  );
}
