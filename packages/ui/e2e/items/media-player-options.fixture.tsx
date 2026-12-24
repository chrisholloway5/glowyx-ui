// A video of twenty seconds that the page makes itself, with two caption files.
import {
  MediaCaptions,
  MediaCaptionsToggle,
  MediaControls,
  MediaElement,
  MediaFullscreen,
  MediaPlay,
  MediaPlayer,
  MediaSeek,
  MediaSettings,
} from "glowyx-ui";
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

const words = (text: string) =>
  URL.createObjectURL(
    new Blob([`WEBVTT\n\n00:00.000 --> 00:20.000\n${text}\n`], { type: "text/vtt" }),
  );

const sound = makeSound(20);
const tracks = [
  {
    src: words('<v Mara>Is that <i>the bell</i>? <img src=x onerror="document.title=1">'),
    srcLang: "en",
    label: "English",
    default: true,
  },
  { src: words("Ist das die Glocke?"), srcLang: "de", label: "Deutsch" },
];

function Scenes() {
  return (
    <div style={{ width: 600 }}>
      <MediaPlayer label="Film">
        <MediaElement src={sound} tracks={tracks} />
        <MediaControls autoHide={1}>
          <MediaSeek className="basis-full" />
          <MediaPlay />
          <MediaCaptionsToggle />
          <MediaSettings />
          <MediaFullscreen />
        </MediaControls>
        <MediaCaptions />
      </MediaPlayer>
    </div>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Scenes />);
