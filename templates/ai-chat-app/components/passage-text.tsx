import { Prose } from "glowyx-ui";
import { Markdown } from "./markdown";

/** The words of a passage: drawn when they are Markdown, and else as they stand in the file. */
export function PassageText({ text, isMarkdown }: { text: string; isMarkdown: boolean }) {
  if (!isMarkdown) {
    return (
      <p className="wrap-anywhere whitespace-pre-wrap font-mono text-sm leading-relaxed">{text}</p>
    );
  }
  return (
    <Prose measure="none">
      <Markdown>{text}</Markdown>
    </Prose>
  );
}
