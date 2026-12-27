import { useMediaSession } from "glowyx-ui";
import { useState } from "react";

/** The picture itself: Firefox and WebKit fetch what stands at an address, and here nothing would answer. */
const cover = "data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=";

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
      <Player title="Low Tide" picture={cover} />
      {isThere && <Player title="Night Bus" picture={cover} />}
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
