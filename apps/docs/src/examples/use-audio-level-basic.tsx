"use client";

import { Button, useAudioLevel } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const turnOff = (microphone: MediaStream | null) => {
  for (const track of microphone?.getTracks() ?? []) track.stop();
};

export default function UseAudioLevelBasic() {
  const [microphone, setMicrophone] = useState<MediaStream | null>(null);
  const [message, setMessage] = useState("The microphone is off.");
  const level = useAudioLevel(microphone);
  const bar = useRef<HTMLDivElement>(null);

  // Written straight to the element: nothing renders while somebody speaks.
  useEffect(
    () =>
      level.subscribe((loudness) => {
        bar.current?.style.setProperty("scale", `${loudness} 1`);
      }),
    [level],
  );

  // The hook leaves the microphone on. Whoever asked for it turns it off.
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
      setMessage("The microphone is on. Say something.");
    } catch {
      setMessage("We can't use your microphone. Allow it in your browser, then try again.");
    }
  }

  function stop() {
    setMicrophone(null);
    setMessage("The microphone is off.");
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      <Button variant="outline" onClick={microphone ? stop : start}>
        {microphone ? "Turn off" : "Turn on the microphone"}
      </Button>
      <div
        aria-hidden="true"
        className="h-2 w-full overflow-hidden rounded-full bg-muted forced-colors:border"
      >
        <div
          ref={bar}
          className="size-full origin-left rounded-full bg-primary rtl:origin-right forced-colors:bg-[Highlight]"
          style={{ scale: "0 1" }}
        />
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {message}
      </p>
    </div>
  );
}
