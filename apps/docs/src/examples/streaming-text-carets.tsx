import { StreamingText } from "glowyx-ui";

export default function StreamingTextCarets() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 text-sm leading-relaxed">
      <StreamingText streaming text="A light that breathes, for an answer in a chat" />
      <StreamingText streaming caret="line" text="A line, for words that go into a document" />
      <StreamingText
        streaming
        caret="block"
        text="$ npm run build"
        className="rounded-lg bg-muted px-3 py-2 font-mono"
      />
    </div>
  );
}
