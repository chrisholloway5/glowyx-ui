"use client";

import { CallControls, CallTile } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const stop = (stream: MediaStream | null) => {
  for (const track of stream?.getTracks() ?? []) track.stop();
};

/** Asks for the camera or the microphone when it is switched on, and ends it when it is switched off. */
function useDevice(kind: "video" | "audio") {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const here = useRef(false);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  useEffect(() => () => stop(stream), [stream]);

  const turn = async (on: boolean) => {
    const next = on ? await navigator.mediaDevices.getUserMedia({ [kind]: true }) : null;
    // The page may have been left while the browser asked.
    if (here.current) setStream(next);
    else stop(next);
  };
  return [stream, turn] as const;
}

export default function CallGridOwnCamera() {
  const [camera, turnCamera] = useDevice("video");
  const [microphone, turnMicrophone] = useDevice("audio");
  const [problem, setProblem] = useState("");

  /** The button waits while the browser asks. */
  const attempt = (turn: (on: boolean) => Promise<void>) => async (on: boolean) => {
    setProblem("");
    try {
      await turn(on);
    } catch {
      setProblem("The browser gave no access. You can join without it.");
    }
  };

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <CallTile
        person={{
          id: "me",
          name: "Mira Halvorsen",
          self: true,
          stream: camera,
          cameraOff: !camera,
          muted: !microphone,
        }}
      />
      <CallControls
        microphone={microphone !== null}
        onMicrophoneChange={attempt(turnMicrophone)}
        camera={camera !== null}
        onCameraChange={attempt(turnCamera)}
      />
      <p role="status" className="text-center text-muted-foreground text-sm">
        {problem}
      </p>
    </div>
  );
}
