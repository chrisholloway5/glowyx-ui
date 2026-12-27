import type {
  VoicePickerContentOwnProps,
  VoicePickerItemOwnProps,
  VoicePickerOwnProps,
  VoicePickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const picker: PropDocs<VoicePickerOwnProps> = {
  voices: {
    type: "VoicePickerVoice[]",
    description:
      "The voices to choose from: id and name, and if you like lang, description, tags, sampleUrl and disabled.",
  },
  value: {
    type: "string | null",
    description: "The id of the chosen voice, when you keep it yourself. null for none.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: string, voice: VoicePickerVoice) => void",
    description: "Runs when somebody chooses. Hearing a sample isn't choosing.",
  },
  valueLabel: {
    type: "string",
    description:
      "The name of the chosen voice from the last visit, to show when it isn't in the list.",
  },
  onSample: {
    type: "(voice: VoicePickerVoice, options: { signal: AbortSignal }) => unknown",
    description:
      "Plays the sample of a voice without a sampleUrl. Return a promise that ends with the sound, and stop when signal says so. A promise that fails marks the voice.",
  },
  layout: {
    type: '"popup" | "grid"',
    default: '"popup"',
    description: "A list that opens from a trigger, or cards on the page.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the trigger, and of the rows or cards.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Whether the voices are on their way.",
  },
  showSearch: {
    type: "boolean",
    description:
      "Whether there is a search, and a filter where the voices speak more than one language. By default from eight voices up. The search finds names, tags, and languages in the reader's words and in their own.",
  },
  open: { type: "boolean", description: "Whether the popup is open, when you control it." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the popup starts open.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Runs when the popup opens or closes.",
  },
  label: {
    type: "string",
    default: '"Voice"',
    description: "What is chosen, for screen readers, where no FieldLabel says it.",
  },
  labels: {
    type: "Partial<VoicePickerLabels>",
    description:
      "The other words: hear, stop, failed, unavailable, loading, empty, noResults, search, results, language and allLanguages.",
  },
  locale: {
    type: "string",
    description: "The language in which languages are named. Default the reader's own.",
  },
  name: { type: "string", description: "The name under which a form gets the id." },
  required: { type: "boolean", default: "false", description: "Whether a form needs an answer." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be chosen, and the popup doesn't open.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Voices can be looked at and heard, but not changed.",
  },
  children: {
    type: "ReactNode",
    description:
      "The parts. By default a VoicePickerTrigger, unless it is a grid, and a VoicePickerContent.",
  },
};

const trigger: PropDocs<VoicePickerTriggerOwnProps> = {
  placeholder: {
    type: "ReactNode",
    default: '"Choose a voice"',
    description: "Shown while nothing is chosen.",
  },
};

const content: PropDocs<VoicePickerContentOwnProps> = {
  children: {
    type: "(voice: VoicePickerVoice) => ReactNode",
    description: "Draws one voice. By default a VoicePickerItem.",
  },
};

const item: PropDocs<VoicePickerItemOwnProps> = {
  voice: { type: "VoicePickerVoice", description: "The voice it stands for." },
};

export default {
  kind: "component",
  id: "voice-picker",
  title: "Voice Picker",
  description: "Lets people hear voices and choose one, in a popup or as cards on the page.",
  category: "ai",
  keywords: [
    "voice selector",
    "text to speech",
    "tts",
    "speech synthesis",
    "voice library",
    "narrator",
    "read aloud",
  ],
  imports: ["VoicePicker"],
  usage:
    '<VoicePicker\n  name="voice"\n  defaultValue="aria"\n  voices={[\n    { id: "aria", name: "Aria", lang: "en-GB", sampleUrl: "/voices/aria.mp3" },\n    { id: "bruno", name: "Bruno", lang: "de-DE", sampleUrl: "/voices/bruno.mp3" },\n  ]}\n/>',
  examples: ["voice-picker-basic", "voice-picker-grid", "voice-picker-browser-voices"],
  exampleTitles: {
    "voice-picker-basic": "In a popup",
    "voice-picker-grid": "Cards on a settings page",
    "voice-picker-browser-voices": "The voices of the device",
  },
  notes: [
    {
      id: "samples",
      title: "Samples",
      text: "A sample is fetched when somebody presses play, never before. One plays at a time, in the whole page, and it stops when another starts, when a voice is chosen and when the popup closes. One that can't be played marks its voice, and the voice can still be chosen. If your service makes samples on request, leave `sampleUrl` out and give `onSample`.",
      code: "<VoicePicker\n  voices={voices}\n  onSample={async (voice, { signal }) => {\n    const answer = await fetch(sampleAddress(voice), { signal });\n    await playToTheEnd(await answer.blob(), signal);\n  }}\n/>",
    },
    {
      id: "browser-voices",
      title: "The voices of the device",
      text: '`useBrowserVoices` gives the voices that the browser has, `pending` while they load, and `speak(text, voiceId)`. They cost nothing and differ on every device: a voice from one computer isn\'t there on the next, and some browsers have none. Keep the name beside the id and give it as `valueLabel`. `useBrowserVoices({ lang: "de" })` gives those of one language.',
      code: "const { voices, pending, speak } = useBrowserVoices();\n\n<VoicePicker\n  voices={voices}\n  loading={pending}\n  onSample={(voice, options) => speak(voice.name, voice.id, options)}\n/>",
    },
    {
      id: "gone",
      title: "A voice that is gone",
      text: "When the chosen voice isn't in `voices`, its name stays with the words that it isn't on this device, and the id stays the value. Nothing else is chosen in its place: that is for the reader to do.",
    },
    {
      id: "parts",
      title: "Parts of your own",
      text: "Compose the parts to change the trigger or a row. `VoicePickerItem` draws one voice and belongs inside `VoicePickerContent`.",
      code: '<VoicePicker voices={voices}>\n  <VoicePickerTrigger placeholder="Who reads?" />\n  <VoicePickerContent>\n    {(voice) => <VoicePickerItem key={voice.id} voice={voice} />}\n  </VoicePickerContent>\n</VoicePicker>',
    },
  ],
  props: [
    {
      component: "VoicePicker",
      rows: picker,
      inherits: {
        text: "Every other prop goes to the div around it. Its attributes are in",
        label: "MDN's page on div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    { component: "VoicePickerTrigger", rows: trigger },
    { component: "VoicePickerContent", rows: content },
    { component: "VoicePickerItem", rows: item },
  ],
  // Open, it would take the focus from the panel.
  panel: { controls: { VoicePicker: { defaultOpen: false } } },
  variants: {
    axes: {
      layout: ["popup", "grid"],
      size: ["md", "sm"],
      state: ["chosen", "nothing chosen", "gone", "loading", "disabled"],
    },
    except: [
      {
        when: { layout: ["grid"], state: ["gone"] },
        why: "Without a trigger no name is shown, so it looks as if nothing were chosen.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space on the trigger", action: "Open the popup, at the chosen voice." },
    { keys: "Arrow keys on a voice", action: "Choose the one before or after it." },
    { keys: "Tab", action: "Goes from the chosen voice to its play button." },
    {
      keys: "Arrow keys on a play button",
      action: "Go to the sample of the voice before or after it.",
    },
    { keys: "Enter or Space on a play button", action: "Plays the sample, or stops it." },
    { keys: "Enter on a voice", action: "Chooses it and closes the popup." },
    { keys: "Escape", action: "Closes the popup and stops the sample." },
  ],
  accessibility:
    "The voices are radio buttons, each beside a play button of its own, whose name says whom it plays: Hear Aria, then Stop Aria. So a screen reader can hear a voice without choosing it. The popup is a dialog that takes the name of the field. The number of voices left after a search and a sample that fails are said aloud.",
  motion:
    "While a sample plays its button follows the loudness and shows how far it is. With reduced motion it shows only how far it is.",
  size: {
    limit: 6400,
    why: "It is a picker in two layouts with a player, a search in two languages, and the browser's own voices.",
  },
  variables: [
    {
      name: "--glowyx-voice-picker-list-height",
      default: "24rem",
      description: "The most height of the popup before its list scrolls.",
      part: "popover-content",
    },
  ],
} as const satisfies Item;
