import type { AudioRecorderOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<AudioRecorderOwnProps> = {
  value: {
    type: "File | null",
    description:
      "The recording. Use with onValueChange to control it. Leave it at null and the next recording can begin at once.",
  },
  defaultValue: { type: "File | null", default: "null", description: "The recording at first." },
  onValueChange: {
    type: "(recording: File | null, details: { duration: number | null }) => void",
    description:
      "Called with the recording once it has ended, and with null when it is deleted. duration is its length in seconds without the pauses: keep it with the file, which often doesn't know it.",
  },
  onError: {
    type: '(error: "denied" | "no-device" | "in-use" | "unsupported" | "failed") => void',
    description: "Called when it can't record, with the reason. The component says it as well.",
  },
  maxDuration: {
    type: "number",
    default: "300",
    description:
      "Seconds, pauses not counted, after which it stops and keeps what there is. Infinity for no limit.",
  },
  deviceId: {
    type: "string",
    default: "the one the browser takes",
    description: "Which microphone, by its id from enumerateDevices.",
  },
  fileName: {
    type: "string",
    default: '"recording"',
    description: "The name of the file without its ending, which follows from its type.",
  },
  layout: {
    type: '"bar" | "card"',
    default: '"bar"',
    description: "One line, or a card with a large button.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The size of its buttons." },
  pausable: {
    type: "boolean",
    default: "true",
    description: "Whether there is a button that pauses.",
  },
  playback: {
    type: "boolean",
    default: "true",
    description: "Whether people can listen to what they recorded.",
  },
  recorder: {
    type: "UseVoiceRecorderReturn",
    description:
      "Your own useVoiceRecorder, to read the sound while it is recorded or to steer it from outside. Its options are yours then: set value in its onComplete, and give both the same limit.",
  },
  name: { type: "string", description: "Sends the recording as a file under this name." },
  required: {
    type: "boolean",
    default: "false",
    description: "The form isn't sent without a recording.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Nothing can be recorded or deleted. A recording that goes on is stopped and kept.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's",
    description: "The language of the lengths, such as “12 seconds”.",
  },
  labels: {
    type: "Partial<AudioRecorderLabels>",
    description:
      "Every word of it, for another language: recorder, ready, intro, record, asking, allow, cancel, recording, paused, left, stop, pause, resume, discard, recorded, file, discarded, question, consequence, confirm, keep, denied, noDevice, inUse, insecure, unsupported, failed, and player with the words of the Audio Player. intro, recorded and consequence are functions of a length in words, left of a time.",
  },
};

export default {
  kind: "component",
  id: "audio-recorder",
  title: "Audio Recorder",
  description: "Records a voice note, plays it back and hands over the file.",
  category: "media",
  keywords: [
    "voice note",
    "voice message",
    "voice memo",
    "microphone",
    "record audio",
    "dictaphone",
    "MediaRecorder",
  ],
  imports: ["AudioRecorder"],
  usage: `export function VoiceNote({ onNote }: { onNote: (note: File | null) => void }) {
  return <AudioRecorder maxDuration={120} onValueChange={onNote} />;
}`,
  clientUsage: true,
  examples: [
    "audio-recorder-note",
    "audio-recorder-in-a-form",
    "audio-recorder-limit",
    "audio-recorder-messages",
  ],
  exampleTitles: {
    "audio-recorder-note": "A voice note",
    "audio-recorder-in-a-form": "In a form",
    "audio-recorder-limit": "Thirty seconds, in a card",
    "audio-recorder-messages": "One after the other",
  },
  props: [{ component: "AudioRecorder", rows, inherits: renderNote("div") }],
  variants: {
    axes: {
      layout: ["bar", "card"],
      size: ["sm", "md", "lg"],
      state: ["idle", "recording", "paused", "recorded", "denied", "disabled"],
    },
  },
  notes: [
    {
      id: "the-microphone",
      title: "When the microphone is on",
      text: "Nobody is asked for the microphone before they press the button, and the words beside it say that the question will come. It is off after stopping, deleting and an error, when the component goes, and when a dialog or a tab around it is hidden. A recording that goes on then is kept if the component is still there. If the headset is pulled out, it ends with what there is.",
    },
    {
      id: "no-microphone",
      title: "Without a microphone",
      text: "The browser gives a page the microphone only over HTTPS and on localhost. In a frame, the page around it has to allow it with `allow=\"microphone\"`. Each reason has a sentence of its own that says what to do. Somebody who can't or won't speak needs another way, such as a text field beside it.",
    },
    {
      id: "the-file",
      title: "The file",
      text: "Chrome and Firefox make WebM, Safari makes MP4, and the ending of the name follows. If your server needs one format, convert it there. The file of most browsers doesn't say how long it is, and a player then shows no end: store the `duration` from `onValueChange` with it and pass it to Audio Player.",
    },
    {
      id: "in-a-form",
      title: "Sending it with a form",
      text: 'With a `name`, or in a Field with one, `new FormData(form)` holds the recording as a file. A form that the browser sends by itself needs `encType="multipart/form-data"`, as for every file. In `onFormSubmit` of Form the value is only the file\'s name: read the FormData there.',
    },
    {
      id: "live",
      title: "Reading the sound while it is recorded",
      text: "Call `useVoiceRecorder` yourself and pass its result as `recorder`. For a look of your own, such as a button that is held in a chat, that hook is enough.",
      code: `const [note, setNote] = useState<File | null>(null);
const recorder = useVoiceRecorder({
  maxDuration: 60_000,
  onData: (chunk) => socket.send(chunk),
  onComplete: (sound) => setNote(new File([sound], "note", { type: sound.type })),
});

return <AudioRecorder recorder={recorder} maxDuration={60} value={note} onValueChange={setNote} />;`,
    },
  ],
  accessibility:
    "One button records and then stops, and keeps the focus. After stopping the focus goes to the play button, and after deleting back to the first one. The start, a pause, the end with its length, the last ten seconds and every error are announced; the running time is not, since a screen reader would talk into the recording. Nothing has to be held down. The red dot has the word “Recording” beside it. More than ten seconds are deleted only after a question.",
  motion:
    "The dot pulses and the waveform runs while it records. With reduced motion the dot stands still, and in place of the waveform a row of bars shows how loud it is.",
  size: {
    limit: 6000,
    why: "The recorder with its two layouts, six ways to fail, the countdown, the question before deleting, the form and all their words are one job here. Apps that don't import it don't carry it.",
  },
  variables: [
    {
      name: "--glowyx-audio-recorder-radius",
      type: "radius",
      default: "1.75rem",
      description: "The corner of the bar and of the card.",
    },
    {
      name: "--glowyx-audio-recorder-pad",
      default: "1.25rem",
      description: "The space inside the card.",
      part: "audio-recorder-card",
    },
    {
      name: "--glowyx-audio-recorder-height",
      default: "7rem",
      description: "The height of the part of the card where the sound is drawn.",
      part: "audio-recorder-stage",
    },
  ],
} as const satisfies Item;
