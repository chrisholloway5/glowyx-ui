import type { MicrophonePickerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<MicrophonePickerOwnProps> = {
  kind: {
    type: '"input" | "output"',
    default: '"input"',
    description: "Microphones, or speakers where the browser can choose one.",
  },
  value: {
    type: "string",
    description:
      'The id of the chosen device, when you keep it yourself. "" is whichever one the system uses.',
  },
  defaultValue: {
    type: "string",
    default: '""',
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(deviceId: string, device: AudioDevice) => void",
    description:
      "Runs when somebody chooses, with the id and the device: its id, label and isDefault.",
  },
  onActiveDeviceChange: {
    type: "(deviceId: string) => void",
    description:
      'Runs with the id to use now whenever that is another one: "" while the chosen device isn\'t connected, and its own id again when it is back.',
  },
  valueLabel: {
    type: "string",
    description:
      "The name of the chosen device from the last visit, to show while it isn't connected.",
  },
  test: {
    type: "boolean",
    default: "true",
    description:
      "Whether the open list shows how loud the chosen microphone is. The microphone is on only while the list is open. Speakers have no test.",
  },
  variant: {
    type: '"outline" | "ghost"',
    default: '"outline"',
    description:
      "A field with a border, or a quiet button for a row of them, such as the bar of a call.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, as Button's: 32, 40 or 44px.",
  },
  label: {
    type: "string",
    default: '"Microphone" or "Speaker"',
    description: "Its name for screen readers, where no FieldLabel gives one.",
  },
  labels: {
    type: "Partial<MicrophonePickerLabels>",
    description:
      "The other words: systemDefault, notConnected, allow, allowHint, tryAgain, none, problems (a sentence for each error), level, speak, heard and silent.",
  },
  name: { type: "string", description: "The name under which a form gets the id." },
  disabled: { type: "boolean", default: "false", description: "Nothing can be chosen." },
  audioDevices: {
    type: "UseAudioDevicesReturn",
    description:
      "What useAudioDevices(kind) gave, if you call it yourself to say more beside the picker. By default the picker calls it.",
  },
};

export default {
  kind: "component",
  id: "microphone-picker",
  title: "Microphone Picker",
  description: "Lets people choose a microphone or a speaker by name, and test it.",
  category: "ai",
  keywords: [
    "audio input",
    "speaker selector",
    "audio devices",
    "mic test",
    "voice settings",
    "headset",
    "call settings",
  ],
  imports: ["MicrophonePicker"],
  usage: '<MicrophonePicker name="microphone" />',
  examples: [
    "microphone-picker-basic",
    "microphone-picker-before-a-call",
    "microphone-picker-denied",
  ],
  picture: { press: false },
  exampleTitles: {
    "microphone-picker-basic": "Choose and test",
    "microphone-picker-denied": "When the browser says no",
  },
  notes: [
    {
      id: "permission",
      title: "It never asks by itself",
      text: 'A browser tells the names of the devices only once somebody has allowed the microphone. Until then a button stands in the picker\'s place, with a line that says why. The question comes when it is pressed, and the microphone is off again as soon as the names are known. A page needs `https://` for any of it, and a page in an `iframe` needs `allow="microphone"`.',
    },
    {
      id: "use-the-device",
      title: "Use what was chosen",
      text: 'Give the id from `onActiveDeviceChange` to whatever records or plays: `useVoiceRecorder({ deviceId })`, or `setSinkId` of a player. It is `""` for the system\'s own choice, which both understand. It also changes when the chosen device is pulled out, and again when it comes back. `onValueChange` tells only what somebody chose.',
      code: 'const [deviceId, setDeviceId] = useState("");\nconst recorder = useVoiceRecorder({ deviceId });\n\n<MicrophonePicker onActiveDeviceChange={setDeviceId} />',
    },
    {
      id: "next-visit",
      title: "On the next visit",
      text: "Keep the id and the label, and give them back as `defaultValue` and `valueLabel`. An id is good for one site in one browser, and a browser makes new ones when somebody clears the data of your site. Then the picker shows the old name as not connected, and the system's microphone is used.",
      code: "<MicrophonePicker\n  defaultValue={saved.id}\n  valueLabel={saved.label}\n  onValueChange={(id, { label }) => save({ id, label })}\n/>",
    },
    {
      id: "use-audio-devices",
      title: "useAudioDevices",
      text: 'The list without the picker: `devices`, `permission` (`"unknown"`, `"prompt"`, `"granted"` or `"denied"`), `error`, `pending`, and `request()`, which asks for the microphone and says whether it was allowed. The first device is the system\'s own, with the id `""`. The list follows what is plugged in and pulled out.',
      code: 'const { devices, permission, request } = useAudioDevices("output");',
    },
    {
      id: "speakers",
      title: "Speakers",
      text: "Safari on phones and some older browsers don't let a page choose the speaker. There the picker says so instead of showing a list that does nothing.",
    },
  ],
  props: [
    {
      component: "MicrophonePicker",
      rows: props,
      inherits: {
        text: "Every other prop goes to the outermost div. Its attributes are in",
        label: "MDN's page on div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "ghost"],
      size: ["md", "sm", "lg"],
      kind: ["input", "output"],
      state: ["ready", "not asked", "denied", "no device"],
    },
  },
  keyboard: [
    { keys: "Enter, Space or Arrow keys", action: "Open the list." },
    { keys: "Arrow keys, Home, End", action: "Move through the devices." },
    { keys: "A letter", action: "Goes to the next device that starts with it." },
    {
      keys: "Enter",
      action:
        "Chooses. With the test the list stays open to show the new microphone's level, and a second Enter closes it.",
    },
    { keys: "Escape", action: "Closes the list." },
  ],
  accessibility:
    "It takes its name from a FieldLabel around it, or from label. The level is a meter, and after three seconds a line says in words whether there was a sound, so the test works without seeing the bar. What went wrong after a press is read out at once. When the button gives way to the list, the focus goes on to the list's trigger.",
  motion:
    "The level follows the sound in twelve steps, without a transition and without rendering. It moves only while the list is open.",
  size: {
    limit: 4500,
    why: "It reads the devices, asks for permission, says what to do in six cases of failure and tests the level.",
  },
} as const satisfies Item;
