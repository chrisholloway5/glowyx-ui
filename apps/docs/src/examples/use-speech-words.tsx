"use client";

import { Button, useSpeech } from "glowyx-ui";

const text =
  "Fold the paper in half, and open it again. Bring both corners to the middle line. Now fold the point down, and turn it over.";

export default function UseSpeechWords() {
  const { status, word, speak, stop } = useSpeech({ lang: "en-GB", rate: 0.9 });
  const isOn = status === "speaking";

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <p className="leading-8">
        {word ? (
          <>
            {text.slice(0, word.start)}
            <mark className="rounded-sm bg-primary text-primary-foreground underline">
              {text.slice(word.start, word.end)}
            </mark>
            {text.slice(word.end)}
          </>
        ) : (
          text
        )}
      </p>
      <Button disabled={status === "unavailable"} onClick={() => (isOn ? stop() : speak(text))}>
        {isOn ? "Stop" : "Read it to me"}
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {status === "unavailable" && "This browser can't read aloud."}
        {status === "failed" && "That didn't work. Try once more."}
      </p>
    </div>
  );
}
