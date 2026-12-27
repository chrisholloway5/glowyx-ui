import { Button, useScreenShare } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

/** What a call has: a button, and the own screen small. */
export function Call() {
  const film = useRef<HTMLVideoElement>(null);
  const [ends, setEnds] = useState(0);
  const { status, stream, start, stop } = useScreenShare({
    onEnd: () => setEnds((count) => count + 1),
  });
  useEffect(() => {
    if (film.current) film.current.srcObject = stream;
  }, [stream]);
  return (
    <>
      <video ref={film} aria-label="Your screen" autoPlay muted playsInline width={320} />
      <Button onClick={stream ? stop : () => void start()}>{stream ? "Stop" : "Share"}</Button>
      <p role="status">{status}</p>
      <p data-testid="ends">{ends}</p>
    </>
  );
}
