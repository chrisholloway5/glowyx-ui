import type { UseVoiceRecorderOptions, UseVoiceRecorderReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseVoiceRecorderOptions> = {
  deviceId: {
    type: "string",
    description:
      "Which microphone, by its id from enumerateDevices. Default: the browser's choice.",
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
      "Gets the recording piece by piece while it goes on, for a service that listens live.",
  },
  timeslice: {
    type: "number",
    default: "1000",
    description: "How many milliseconds of sound go into a piece for onData.",
  },
};

const rows: PropDocs<UseVoiceRecorderReturn> = {
  state: {
    type: '"idle" | "asking" | "recording" | "paused" | "error"',
    description: "What it does now. While it is asking, the browser's own question is open.",
  },
  error: {
    type: '"denied" | "no-device" | "in-use" | "unsupported" | "failed" | null',
    description: "Why it is in the state error.",
  },
  stream: {
    type: "MediaStream | null",
    description: "The microphone's sound while it records, for useAudioLevel.",
  },
  startedAt: {
    type: "number | null",
    description:
      "When it began, in milliseconds since 1970, moved on by the length of each pause. The time now less this is the time recorded.",
  },
  pausedAt: { type: "number | null", description: "When the pause began that it is in." },
  start: {
    type: "() => void",
    description: "Asks for the microphone and records. Does nothing while it asks or records.",
  },
  pause: { type: "() => void", description: "Rests, and keeps the microphone." },
  resume: { type: "() => void", description: "Goes on after a pause." },
  stop: { type: "() => void", description: "Ends the recording and hands it to onComplete." },
  cancel: {
    type: "() => void",
    description: "Ends the recording and throws it away. Also clears an error.",
  },
};

export default {
  kind: "hook",
  id: "use-voice-recorder",
  title: "useVoiceRecorder",
  description:
    "Records the microphone and hands you the sound, with its permission and its errors.",
  category: "hooks",
  keywords: [
    "voice message",
    "microphone",
    "audio recorder",
    "media recorder",
    "dictation",
    "voice note",
    "speech",
  ],
  imports: ["useVoiceRecorder"],
  usage:
    'export function Recorder({ onRecorded }: { onRecorded: (sound: Blob) => void }) {\n  const { state, start, stop } = useVoiceRecorder({ onComplete: onRecorded });\n\n  return (\n    <button type="button" onClick={state === "recording" ? stop : start}>\n      {state === "recording" ? "Stop" : "Record"}\n    </button>\n  );\n}',
  clientUsage: true,
  examples: ["use-voice-recorder-voice-note", "use-voice-recorder-pause"],
  exampleTitles: {
    "use-voice-recorder-voice-note": "Record, listen, record again",
    "use-voice-recorder-pause": "With pauses, a limit and a level",
  },
  notes: [
    {
      id: "errors",
      title: "Say what went wrong",
      text: "Each reason asks something else of people, so have a sentence for each, as the first example does. `denied`: they or their browser said no, and most browsers don't ask twice. `no-device`: no microphone, or the chosen one has gone. `in-use`: another program has it. `unsupported`: the browser can't record, or the page has no HTTPS. `failed`: anything else.",
    },
    {
      id: "microphone-off",
      title: "The microphone goes off",
      text: "After stop, cancel and an error, and when the component goes, also when somebody says yes only after that. So the browser's red dot never stays behind.",
    },
    {
      id: "cut-off",
      title: "When it ends too early",
      text: "If the microphone is pulled out, the recording ends as after `stop`, and `onComplete` gets what there is. It gets that too when the recording fails halfway, and then the state is `error`. After `stop` it gets the recording even if the component has gone by then.",
    },
    {
      id: "format",
      title: "The format",
      text: "Browsers record different ones: WebM in Chrome and Firefox, MP4 in Safari. `type` says which it is, so send it along with the sound, and let your server turn it into what you need.",
      code: 'onComplete: (sound, { duration, type }) => {\n  const form = new FormData();\n  form.append("sound", sound, type.startsWith("audio/mp4") ? "note.m4a" : "note.webm");\n  form.append("duration", String(duration));\n  fetch("/api/notes", { method: "POST", body: form });\n}',
    },
    {
      id: "length",
      title: "The length",
      text: "Many browsers write no length into what they record, and a player then shows none or a wrong one. `duration` is measured here: keep it with the sound and show it yourself.",
    },
    {
      id: "pieces",
      title: "Pieces for a live service",
      text: "Only the first piece has the head of the file, so the others can't be played by themselves. Send all of them in their order.",
    },
  ],
  signature: "useVoiceRecorder(options?: UseVoiceRecorderOptions): UseVoiceRecorderReturn",
  parameters: {
    "options.deviceId": options.deviceId,
    "options.maxDuration": options.maxDuration,
    "options.onComplete": options.onComplete,
    "options.onData": options.onData,
    "options.timeslice": options.timeslice,
  },
  returns: {
    type: "UseVoiceRecorderReturn",
    description:
      "The state and what to do with it. The functions are the same on every render. It doesn't render by itself while it records: take useNow for a clock.",
    rows,
  },
  accessibility:
    "Say in words that it records, in an element with role status, and not only with a colour or a red dot. Use one button for Record and Stop, or put the focus on the one that takes its place. Don't put the running time in a live region.",
} as const satisfies Item;
