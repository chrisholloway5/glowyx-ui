// Films that have only sound, which the page makes itself, and one that is never loaded.
import { VideoPlayer } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function makeSound(seconds: number) {
  const samples = new Uint8Array(8000 * seconds).fill(128);
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return URL.createObjectURL(
    new Blob([...head, ...format, "data", Uint32Array.of(length), samples], { type: "audio/wav" }),
  );
}

const poster = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><path fill="#2c3f73" d="M0 0h160v90H0z"/></svg>')}`;
const captions = [
  {
    src: `data:text/vtt,${encodeURIComponent("WEBVTT\n\n00:00.000 --> 00:20.000\nHello.")}`,
    srcLang: "en",
    label: "English",
    default: true,
  },
];

const film = makeSound(60);
const short = makeSound(1);

function Scenes() {
  return (
    <div style={{ maxWidth: 600 }}>
      <button type="button">Before</button>
      <VideoPlayer label="Film" src={film} poster={poster} captions={captions} />
      <VideoPlayer
        label="Short"
        src={short}
        poster={poster}
        endContent={<a href="#next">What comes next</a>}
      />
      <VideoPlayer label="Tall" ratio={9 / 16} preload="none" />
    </div>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Scenes />);
