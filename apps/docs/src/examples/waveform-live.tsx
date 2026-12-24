"use client";

import { Button, LiveWaveform } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const turnOff = (microphone: MediaStream | null) => {
  for (const track of microphone?.getTracks() ?? []) track.stop();
};

export default function WaveformLive() {
  const [microphone, setMicrophone] = useState<MediaStream | null>(null);
  const [refused, setRefused] = useState(false);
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
    setRefused(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (here.current) setMicrophone(stream);
      else turnOff(stream);
    } catch {
      setRefused(true);
    }
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <LiveWaveform stream={microphone} active={microphone !== null} variant="mirror" />
      <div className="flex flex-wrap items-center gap-4">
        <Button
          variant={microphone ? "secondary" : "default"}
          onClick={microphone ? () => setMicrophone(null) : start}
        >
          {microphone ? "Stop" : "Listen to me"}
        </Button>
        <p role="status" className="min-w-0 flex-1 text-muted-foreground text-sm">
          {microphone
            ? "Listening. Nothing is kept."
            : refused
              ? "We can’t use your microphone. Allow it in your browser, then try again."
              : "The microphone is off."}
        </p>
      </div>
    </div>
  );
}
