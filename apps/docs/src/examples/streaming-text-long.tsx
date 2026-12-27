"use client";

import { Button, Label, StreamingText, Switch, useInterval, useStickToBottom } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const story =
  "The night train left Lisbon at half past nine with eleven passengers and a crate of oranges. By midnight the oranges had been shared out, and everybody knew where everybody else was going. Only the woman by the window had not said a word.";

/** Some 5,000 words in 120 paragraphs. */
const answer = Array.from({ length: 120 }, (_, i) => `${i + 1}. ${story}`).join("\n\n");

function Paragraph({ children, onDrawn }: { children: string; onDrawn: () => void }) {
  useEffect(onDrawn);
  return <p className="not-first:mt-3">{children}</p>;
}

/** Stands in for your Markdown engine: it draws every paragraph of what it is given. */
function Markdown({ children, onDrawn }: { children: string; onDrawn: () => void }) {
  const paragraphs = Object.entries(children.trim().split("\n\n"));
  return (
    <>
      {paragraphs.map(([key, text]) => (
        <Paragraph key={key} onDrawn={onDrawn}>
          {text}
        </Paragraph>
      ))}
    </>
  );
}

export default function StreamingTextLong() {
  const [length, setLength] = useState(answer.length);
  const [split, setSplit] = useState(true);
  const streaming = length < answer.length;
  useInterval(() => setLength(length + 600), streaming ? 100 : null);
  const { viewportRef, contentRef } = useStickToBottom();

  // Written straight into the page, so that the counting draws nothing itself.
  const output = useRef<HTMLOutputElement>(null);
  const drawn = useRef(0);
  const count = () => {
    drawn.current += 1;
    if (output.current) output.current.textContent = drawn.current.toLocaleString("en");
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-4 text-sm">
      <section
        ref={viewportRef}
        aria-label="A long answer"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls must be reachable
        tabIndex={0}
        className="h-64 overflow-y-auto rounded-xl border border-border p-4 leading-relaxed focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <div ref={contentRef}>
          <StreamingText
            text={answer.slice(0, length)}
            streaming={streaming}
            split={split}
            renderMarkdown={(markdown) => <Markdown onDrawn={count}>{markdown}</Markdown>}
          />
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Label className="flex items-center gap-2">
          <Switch checked={split} onCheckedChange={setSplit} disabled={streaming} />
          Block by block
        </Label>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            drawn.current = 0;
            setLength(0);
          }}
        >
          Write it again
        </Button>
      </div>
      <p className="text-muted-foreground">
        Paragraphs drawn for these 120:{" "}
        <output ref={output} className="text-foreground tabular-nums" />
      </p>
    </div>
  );
}
