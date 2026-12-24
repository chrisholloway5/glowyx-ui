// A video and a sound of twenty seconds that the page makes itself, in a real player.
import { DirectionProvider } from "@base-ui/react/direction-provider";
import {
  MediaControls,
  MediaElement,
  MediaFullscreen,
  MediaPlay,
  MediaPlayer,
  MediaSeek,
  MediaTime,
  MediaVolume,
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

const sound = makeSound(20);

function Scenes() {
  return (
    <DirectionProvider direction={document.dir === "rtl" ? "rtl" : "ltr"}>
      <div style={{ width: 600 }}>
        <MediaPlayer label="Film">
          <MediaElement src={sound} />
          <MediaControls autoHide={1}>
            <MediaPlay />
            <MediaVolume />
            <MediaSeek />
            <MediaTime />
            <MediaFullscreen />
          </MediaControls>
        </MediaPlayer>
        <button type="button">Outside</button>
        <MediaPlayer label="Song" surface="card">
          <MediaElement kind="audio" src={sound} />
          <MediaControls>
            <MediaPlay />
            <MediaTime show="remaining" />
          </MediaControls>
        </MediaPlayer>
      </div>
    </DirectionProvider>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Scenes />);
