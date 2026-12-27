import type { UseMediaRecorderOptions, UseMediaRecorderReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseMediaRecorderOptions> = {
  type: {
    type: "string",
    description:
      'What to record, such as "video/mp4". The browser takes its own choice when it can\'t.',
  },
  maxDuration: {
    type: "number",
    description: "Stops by itself after so many milliseconds, pauses not counted. Default: never.",
  },
  onComplete: {
    type: "(recording: Blob, details: { duration: number; type: string }) => void",
    description:
      "Gets the recording once it has ended, with its length in milliseconds without the pauses. Not after cancel, and not when nothing was recorded.",
  },
  onData: {
    type: "(chunk: Blob) => void",
    description:
      "Gets the recording piece by piece while it goes on, for a service that takes it live.",
  },
  timeslice: {
    type: "number",
    default: "1000",
    description: "How many milliseconds go into a piece for onData.",
  },
  videoBitsPerSecond: {
    type: "number",
    description:
      "How much the picture may take, in bits per second. Default: the browser's choice.",
  },
  audioBitsPerSecond: {
    type: "number",
    description: "How much the sound may take, in bits per second. Default: the browser's choice.",
  },
};

const rows: PropDocs<UseMediaRecorderReturn> = {
  state: {
    type: '"idle" | "recording" | "paused" | "error"',
    description: "What it does now.",
  },
  error: {
    type: '"unsupported" | "no-track" | "failed" | null',
    description: "Why it is in the state error. no-track: nothing in the stream is on any more.",
  },
  stream: { type: "MediaStream | null", description: "The stream while it records." },
  startedAt: {
    type: "number | null",
    description:
      "When it began, in milliseconds since 1970, moved on by the length of each pause: now less this is the time recorded, as useElapsed counts it.",
  },
  pausedAt: { type: "number | null", description: "When the pause began that it is in." },
  start: {
    type: "(stream: MediaStream) => boolean",
    description: "Records the stream, and says whether it does. Not while a recording goes on.",
  },
  pause: { type: "() => void", description: "Rests." },
  resume: { type: "() => void", description: "Goes on after a pause." },
  stop: { type: "() => void", description: "Ends the recording and hands it to onComplete." },
  cancel: {
    type: "() => void",
    description: "Ends the recording and throws it away. Also clears an error.",
  },
};

export default {
  kind: "hook",
  id: "use-media-recorder",
  title: "useMediaRecorder",
  description: "Records a camera, a shared screen or a canvas of the page into a file.",
  category: "hooks",
  keywords: [
    "screen recorder",
    "canvas recording",
    "video recorder",
    "screen share",
    "capture stream",
    "webm",
  ],
  imports: ["Button", "useMediaRecorder"],
  usage: `export function RecordCall({ stream, onFilm }: { stream: MediaStream; onFilm: (film: Blob) => void }) {
  const { state, start, stop } = useMediaRecorder({ onComplete: onFilm });
  const isRecording = state === "recording";

  return (
    <Button onClick={() => (isRecording ? stop() : start(stream))}>
      {isRecording ? "Stop" : "Record the call"}
    </Button>
  );
}`,
  clientUsage: true,
  examples: ["use-media-recorder-basic", "use-media-recorder-screen"],
  exampleTitles: {
    "use-media-recorder-basic": "A canvas as a film",
    "use-media-recorder-screen": "The screen, with a pause",
  },
  notes: [
    {
      id: "your-stream",
      title: "The stream stays yours",
      text: "No track is stopped here, so the camera or the sharing stays on after `stop` and `cancel`. End the tracks yourself when you are done, as the second example does. For the microphone alone take `useVoiceRecorder`, which asks for it and turns it off again.",
    },
    {
      id: "cut-off",
      title: "When it ends by itself",
      text: "People end the sharing in the browser's own bar, or pull the camera out. The recording then ends as after `stop`, and `onComplete` gets what there is. It also does when the recording fails halfway, and the state is `error` then. Tracks that are added to the stream or taken from it while it records make it fail in every browser.",
    },
    {
      id: "format",
      title: "What the file is",
      text: "Chrome and Firefox record WebM, Safari MP4, and newer versions of Chrome can do both: ask for it with `type: \"video/mp4\"` and look at the `type` that comes back. A WebM recorded in a browser doesn't say how long it is, so a player may show no length and can't jump at first. Use `duration`, or let your server write the file anew.",
    },
    {
      id: "changes",
      title: "Changes while it records",
      text: "`maxDuration` counts at once. The type, the bit rates and `timeslice` are read when `start` is called. Only the first piece that `onData` gets has the head of the file, so the others can't be played by themselves: send them all, in their order.",
    },
  ],
  signature: "useMediaRecorder(options?: UseMediaRecorderOptions): UseMediaRecorderReturn",
  parameters: {
    "options.type": options.type,
    "options.maxDuration": options.maxDuration,
    "options.onComplete": options.onComplete,
    "options.onData": options.onData,
    "options.timeslice": options.timeslice,
    "options.videoBitsPerSecond": options.videoBitsPerSecond,
    "options.audioBitsPerSecond": options.audioBitsPerSecond,
  },
  returns: {
    type: "UseMediaRecorderReturn",
    description: "What it does, and what you can do. The functions are the same in every render.",
    rows,
  },
  accessibility:
    "Say in words that it records, in a status region and not with a red dot alone. Take one button for both, so that the focus stays on the one that stops it. Keep the running time out of the live region.",
} as const satisfies Item;
