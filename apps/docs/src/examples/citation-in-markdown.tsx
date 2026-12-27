"use client";

import { Button, Citation, type CitationSource, StreamingText, useInterval } from "glowyx-ui";
import { useState } from "react";

const answer =
  "Bees fly from about 10 °C.[^1] Below that they stay in the hive and keep each other warm.[^2] Feed them only if the hive feels light in February.[^1]";

/** They come from your server one after the other, some of them after the text. */
const sources: CitationSource[] = [
  { title: "The year of a beekeeper", href: "https://bees.example/year" },
  { title: "How a hive stays warm", href: "https://nature.example/hive" },
];

/** Stands in for your Markdown engine. In it, map the tag for a footnote to a Citation. */
function Markdown({ children, found }: { children: string; found: CitationSource[] }) {
  return (
    <p>
      {Object.entries(children.split(/(\[\^\d+\])/)).map(([key, part]) => {
        const number = Number(/^\[\^(\d+)\]$/.exec(part)?.[1]);
        return number ? <Citation key={key} index={number} source={found[number - 1]} /> : part;
      })}
    </p>
  );
}

export default function CitationInMarkdown() {
  const [step, setStep] = useState(30);
  const length = step * 6;
  useInterval(() => setStep(step + 1), step < 30 ? 80 : null);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <StreamingText
        text={answer.slice(0, length)}
        streaming={length < answer.length}
        renderMarkdown={(markdown) => (
          <Markdown found={step < 22 ? [] : step < 30 ? sources.slice(0, 1) : sources}>
            {markdown}
          </Markdown>
        )}
        className="min-h-24 w-full leading-relaxed"
      />
      <Button variant="outline" size="sm" onClick={() => setStep(0)}>
        Ask again
      </Button>
    </div>
  );
}
