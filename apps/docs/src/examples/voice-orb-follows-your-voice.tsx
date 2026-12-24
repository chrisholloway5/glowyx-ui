"use client";

import { Button, VoiceOrb, type VoiceOrbState } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const turnOff = (microphone: MediaStream | null) => {
  for (const track of microphone?.getTracks() ?? []) track.stop();
};

const words = {
  idle: "Press the button and say something.",
  connecting: "Allow the microphone to begin.",
  listening: "Listening. Nothing is kept.",
  muted: "We can’t use your microphone. Allow it in your browser, then try again.",
};

export default function VoiceOrbFollowsYourVoice() {
  const [microphone, setMicrophone] = useState<MediaStream | null>(null);
  const [state, setState] = useState<Exclude<VoiceOrbState, "thinking" | "speaking">>("idle");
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
    setState("connecting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!here.current) return turnOff(stream);
      setMicrophone(stream);
      setState("listening");
    } catch {
      setState("muted");
    }
  }

  function stop() {
    setMicrophone(null);
    setState("idle");
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
      <VoiceOrb state={state} source={microphone} size="lg" />
      <p role="status" className="text-muted-foreground text-sm">
        {words[state]}
      </p>
      <Button
        variant={microphone ? "secondary" : "default"}
        loading={state === "connecting"}
        onClick={microphone ? stop : start}
      >
        {microphone ? "Stop" : "Talk"}
      </Button>
    </div>
  );
}
