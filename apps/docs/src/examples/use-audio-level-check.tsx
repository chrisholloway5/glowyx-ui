"use client";

import { Button, useAudioLevel } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const messages = {
  off: "Check that we can hear you before you join.",
  quiet: "We can't hear you yet. Say hello.",
  heard: "We can hear you. You're ready to join.",
  refused: "We can't use your microphone. Allow it in your browser, then try again.",
};

const turnOff = (microphone: MediaStream | null) => {
  for (const track of microphone?.getTracks() ?? []) track.stop();
};

export default function UseAudioLevelCheck() {
  const [microphone, setMicrophone] = useState<MediaStream | null>(null);
  const [state, setState] = useState<keyof typeof messages>("off");
  const level = useAudioLevel(microphone, { active: state === "quiet" });

  // Renders once, when the voice is there, and not sixty times a second.
  useEffect(
    () =>
      level.subscribe((loudness) => {
        if (loudness > 0.4) setState((now) => (now === "quiet" ? "heard" : now));
      }),
    [level],
  );

  // Heard once is enough: the microphone goes off again.
  useEffect(() => {
    if (state === "heard") setMicrophone(null);
  }, [state]);
  useEffect(() => () => turnOff(microphone), [microphone]);

  // Somebody may leave while the browser still asks: then nobody else would turn it off.
  const here = useRef(false);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);

  function stop() {
    setMicrophone(null);
    setState("off");
  }

  async function check() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!here.current) return turnOff(stream);
      setMicrophone(stream);
      setState("quiet");
    } catch {
      setState("refused");
    }
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <p role="status" className="text-sm">
        {messages[state]}
      </p>
      <Button variant="secondary" onClick={state === "quiet" ? stop : check}>
        {state === "quiet" ? "Stop" : state === "heard" ? "Check again" : "Check my microphone"}
      </Button>
    </div>
  );
}
