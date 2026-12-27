"use client";

import { Button, Prose, useSpeech } from "glowyx-ui";
import { PauseIcon, PlayIcon, SquareIcon } from "lucide-react";

const story =
  "The ferry leaves at six. By then the bakery has been awake for hours, and the smell of bread lies over the whole harbour. " +
  "Marta carries two baskets down the steps, one for the crew and one to sell. " +
  "Nobody speaks much before the first coffee. The gulls do it for them.";

export default function UseSpeechBasic() {
  const { status, speak, pause, resume, stop } = useSpeech({ lang: "en-GB" });
  const isOn = status === "speaking" || status === "paused";

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={status === "unavailable"}
          onClick={() => {
            if (status === "speaking") pause();
            else if (status === "paused") resume();
            else speak(story);
          }}
        >
          {status === "speaking" ? <PauseIcon /> : <PlayIcon />}
          {status === "speaking" ? "Pause" : status === "paused" ? "Go on" : "Listen"}
        </Button>
        <Button variant="ghost" disabled={!isOn} focusableWhenDisabled onClick={stop}>
          <SquareIcon />
          Stop
        </Button>
      </div>
      <Prose>
        <p>{story}</p>
      </Prose>
      <p role="status" className="text-muted-foreground text-sm">
        {status === "unavailable" && "This browser can't read aloud."}
        {status === "failed" && "That didn't work. Try once more."}
      </p>
    </div>
  );
}
