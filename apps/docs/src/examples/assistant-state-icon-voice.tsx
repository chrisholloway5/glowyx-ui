"use client";

import { AssistantStateIcon, Button, useAudioLevel } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

/** Only this is drawn anew while somebody speaks. */
function Ear({ microphone }: { microphone: MediaStream | null }) {
  const audio = useAudioLevel(microphone);
  const [level, setLevel] = useState(0);
  useEffect(() => audio.subscribe(setLevel), [audio]);
  return <AssistantStateIcon state={microphone ? "listening" : "idle"} level={level} />;
}

const turnOff = (microphone: MediaStream | null) => {
  for (const track of microphone?.getTracks() ?? []) track.stop();
};

export default function AssistantStateIconVoice() {
  const [microphone, setMicrophone] = useState<MediaStream | null>(null);
  const [words, setWords] = useState("Press the button and say something.");
  useEffect(() => () => turnOff(microphone), [microphone]);

  // Somebody may leave while the browser still asks: then nobody else would turn it off.
  const here = useRef(false);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!here.current) return turnOff(stream);
      setMicrophone(stream);
      setWords("I’m listening. Nothing is kept.");
    } catch {
      setWords("We can’t use your microphone. Allow it in your browser, then try again.");
    }
  }

  function stop() {
    setMicrophone(null);
    setWords("Press the button and say something.");
  }

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3 text-center">
      <Button variant="outline" onClick={microphone ? stop : start}>
        <Ear microphone={microphone} />
        {microphone ? "Stop" : "Talk to the assistant"}
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {words}
      </p>
    </div>
  );
}
