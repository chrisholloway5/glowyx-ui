"use client";

import { Button, Code, Link, StreamingText, safeUrl, useInterval } from "glowyx-ui";
import type { ReactNode } from "react";
import { useState } from "react";

const answer = `Three things keep a lemon tree well **through the winter**:

- a *cool* room, between 5 and 12 °C
- a place at the window, where it is light
- water only every three weeks

To see how dry the soil is, read \`moisture\` from the sensor. Below 20 it is time to water. There is more in [the guide](https://garden.example/lemon).`;

/** What stands within a line. */
function words(line: string): ReactNode[] {
  const parts = line.split(/(\*\*.+?\*\*|\*.+?\*|`.+?`|\[.+?\]\(.+?\))/);
  return Object.entries(parts).map(([key, part]) => {
    if (part.startsWith("**")) return <strong key={key}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*")) return <em key={key}>{part.slice(1, -1)}</em>;
    if (part.startsWith("`")) return <Code key={key}>{part.slice(1, -1)}</Code>;
    const [, name, address] = /^\[(.+)\]\((.+)\)$/.exec(part) ?? [];
    // A model wrote the address, so it is looked at first. One that isn't safe stays text.
    const url = safeUrl(address);
    if (!name) return part;
    return url ? (
      <Link key={key} href={url.href}>
        {name}
      </Link>
    ) : (
      name
    );
  });
}

/** Stands in for the Markdown engine of your app. This one knows just enough for the text above. */
function Markdown({ children }: { children: string }) {
  const lines = children.trim().split("\n");
  if (!children.startsWith("- ")) return <p className="not-first:mt-3">{words(lines.join(" "))}</p>;
  return (
    <ul className="mt-3 list-disc space-y-1 ps-5 marker:text-muted-foreground">
      {Object.entries(lines).map(([key, line]) => (
        <li key={key}>{words(line.slice(2))}</li>
      ))}
    </ul>
  );
}

export default function StreamingTextMarkdown() {
  const [length, setLength] = useState(answer.length);
  const streaming = length < answer.length;
  useInterval(() => setLength(length + 40), streaming ? 250 : null);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <StreamingText
        text={answer.slice(0, length)}
        streaming={streaming}
        fade
        renderMarkdown={(markdown) => <Markdown>{markdown}</Markdown>}
        className="min-h-48 w-full text-sm leading-relaxed"
      />
      <Button variant="outline" size="sm" onClick={() => setLength(0)}>
        Ask again
      </Button>
    </div>
  );
}
