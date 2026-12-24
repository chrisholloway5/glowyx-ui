import { MicrophonePicker } from "glowyx-ui";
import { createRoot } from "react-dom/client";

/** Two microphones: one is silent, the other hears a tone. Neither has a name before it is allowed. */
const names: Record<string, string> = { quiet: "Quiet Mic", tone: "Loud Mic (0d8c:0014)" };
const given: MediaStream[] = [];
let allowed = false;

function listen(id: string) {
  const audio = new AudioContext();
  const out = audio.createMediaStreamDestination();
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  volume.gain.value = id === "tone" ? 0.5 : 0;
  tone.connect(volume).connect(out);
  tone.start();
  return out.stream;
}

Object.defineProperty(navigator, "mediaDevices", {
  value: Object.assign(new EventTarget(), {
    enumerateDevices: async () =>
      Object.entries(names).map(([deviceId, label]) => ({
        kind: "audioinput",
        deviceId,
        groupId: deviceId,
        label: allowed ? label : "",
      })),
    getUserMedia: async ({ audio }: { audio: { deviceId?: { exact: string } } }) => {
      allowed = true;
      const stream = listen(audio.deviceId?.exact ?? "quiet");
      given.push(stream);
      return stream;
    },
  }),
});
navigator.permissions.query = async () =>
  Object.assign(new EventTarget(), { state: allowed ? "granted" : "prompt" }) as PermissionStatus;

/** How many microphones are on now. */
Object.assign(window, {
  listening: () =>
    given.filter((one) => one.getTracks().some((track) => track.readyState === "live")).length,
});

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ padding: 40, width: 360 }}>
      <MicrophonePicker name="microphone" />
    </div>,
  );
