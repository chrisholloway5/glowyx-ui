import { useMediaSession } from "glowyx-ui";
import { useState } from "react";

function Player({ title, picture }: { title: string; picture: string }) {
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  useMediaSession({
    track: { title, artist: "Mara Lindqvist", artwork: [{ src: picture, sizes: "96x96" }] },
    playing,
    position,
    duration: 60,
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onSeek: setPosition,
    onStop: () => setPlaying(false),
  });
  return (
    <button type="button" onClick={() => setPlaying(!playing)}>
      {`${title}: ${playing ? "plays" : "rests"} at ${position}`}
    </button>
  );
}

export function Page() {
  const [isThere, setThere] = useState(true);
  return (
    <>
      <Player title="Low Tide" picture="/cover.png" />
      {isThere && <Player title="Night Bus" picture="/cover.png" />}
      <button type="button" onClick={() => setThere(false)}>
        Away
      </button>
    </>
  );
}

/** An address that no browser can read. */
export function Broken() {
  return <Player title="Low Tide" picture="https://[" />;
}
