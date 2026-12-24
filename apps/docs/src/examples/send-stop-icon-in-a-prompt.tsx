"use client";

import { Button, SendStopIcon, Textarea } from "glowyx-ui";
import { useEffect, useState } from "react";

const answer =
  "Soak the beans overnight, then simmer them for an hour. Salt them at the end, so that the skins stay soft.";
const words = answer.split(" ");
const names = { voice: "Speak", send: "Send", waiting: "Stop", stop: "Stop" };

export default function SendStopIconInAPrompt() {
  const [text, setText] = useState("");
  // How many words of the answer are there: null while nothing is asked.
  const [shown, setShown] = useState<number | null>(null);
  const [answering, setAnswering] = useState(false);

  useEffect(() => {
    if (!answering || shown === null) return;
    const timer = setTimeout(
      () => (shown < words.length ? setShown(shown + 1) : setAnswering(false)),
      shown === 0 ? 1200 : 120,
    );
    return () => clearTimeout(timer);
  }, [answering, shown]);

  const state = answering ? (shown ? "stop" : "waiting") : text.trim() ? "send" : "voice";

  const press = () => {
    if (state === "voice") return setText("How do I cook dried beans?");
    if (state !== "send") return setAnswering(false);
    setText("");
    setShown(0);
    setAnswering(true);
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="min-h-18 text-sm">
        {shown ? words.slice(0, shown).join(" ") : "Ask something about cooking."}
      </p>
      <div className="relative">
        <Textarea
          aria-label="Your question"
          placeholder="Ask a question"
          className="pe-14"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (state === "send") press();
          }}
        />
        <Button
          size="icon-sm"
          className="absolute end-2 bottom-2 rounded-full"
          aria-label={names[state]}
          onClick={press}
        >
          <SendStopIcon state={state} size="md" />
        </Button>
      </div>
    </div>
  );
}
