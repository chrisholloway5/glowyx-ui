import type {
  UseBrowserDictationOptions,
  UseBrowserDictationReturn,
  VoiceInputBarOwnProps,
  VoiceInputButtonOwnProps,
  VoiceInputProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<Omit<VoiceInputProps, "children">> = {
  state: {
    type: '"idle" | "asking" | "recording" | "paused" | "transcribing" | "error"',
    description:
      "What it does now: the state of the hook. Set transcribing yourself while your service writes the words down. Required.",
  },
  onStart: { type: "() => void", description: "Called to begin. Required." },
  onStop: {
    type: "() => void",
    description: "Called to end it and use what was said. Required.",
  },
  onCancel: {
    type: "() => void",
    description:
      "Called to throw it away, and to put an error away. Without it nothing offers to cancel.",
  },
  onPause: { type: "() => void", description: "With onResume it offers a pause." },
  onResume: { type: "() => void", description: "Called to go on after a pause." },
  stream: {
    type: "MediaStream | null",
    description:
      "The microphone's sound, for the picture of the voice. Without it the bar shows the words.",
  },
  startedAt: {
    type: "number | null",
    description: "When it began, in milliseconds since 1970, moved on by each pause.",
  },
  pausedAt: { type: "number | null", description: "When the pause began that it is in." },
  error: {
    type: '"denied" | "no-device" | "in-use" | "unsupported" | "failed" | null',
    description: 'Why it is in the state error. Default: "failed".',
  },
  transcript: {
    type: "string",
    default: '""',
    description: "The words so far that are final. They take the place of the picture.",
  },
  interim: {
    type: "string",
    default: '""',
    description: "The words after them that may still change.",
  },
  silent: {
    type: "boolean",
    description:
      "Whether nothing at all is heard, which the bar then says. Default: measured from the stream, after five seconds.",
  },
  labels: {
    type: "Partial<VoiceInputLabels>",
    description:
      "The words it writes itself: the names of the buttons, what it says of each state, and error, a function from the reason to a sentence.",
  },
};

const buttonProps: PropDocs<VoiceInputButtonOwnProps> = {
  mode: {
    type: '"toggle" | "hold"',
    default: '"toggle"',
    description:
      "hold: it listens for as long as it is held, and a short press still begins and ends it.",
  },
  variant: {
    type: '"ghost" | "default"',
    default: '"ghost"',
    description: "How much it stands out before it listens. While it listens it is always filled.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The side: 32, 40 or 44px." },
};

const barProps: PropDocs<Omit<VoiceInputBarOwnProps, "children">> = {
  finalFocus: {
    type: "RefObject<HTMLElement | null>",
    description:
      "What takes the focus when the bar goes while it had it. Default: the text in the bar, that of the form, or else the button.",
  },
};

const options: PropDocs<UseBrowserDictationOptions> = {
  lang: {
    type: "string",
    description: 'The language that is spoken, such as "nl-NL". Default: that of the page.',
  },
  onInterim: {
    type: "(words: string) => void",
    description: 'Gets the words that may still change, each time they do, and "" after that.',
  },
  onFinal: {
    type: "(words: string) => void",
    description: "Gets each piece that is final, while the person goes on speaking.",
  },
  onComplete: {
    type: "(transcript: string) => void",
    description: "Gets all the words once, at the end. Not after cancel, and not without words.",
  },
};

const answers: PropDocs<UseBrowserDictationReturn> = {
  supported: {
    type: "boolean",
    description: "Whether this browser can do it. false on a server and until hydration.",
  },
  state: {
    type: '"idle" | "asking" | "recording" | "transcribing" | "error"',
    description: "What it does now. transcribing: the last words are on their way.",
  },
  error: {
    type: '"denied" | "no-device" | "in-use" | "unsupported" | "failed" | null',
    description: "Why it is in the state error.",
  },
  transcript: { type: "string", description: "The words that are final." },
  interim: { type: "string", description: "The words after them that may still change." },
  silent: { type: "boolean", description: "Whether it has heard nothing for five seconds." },
  startedAt: { type: "number | null", description: "When it began to listen." },
  stream: { type: "null", description: "The browser keeps the sound to itself." },
  pausedAt: { type: "null", description: "It can't pause." },
  start: { type: "() => void", description: "Asks for the microphone and listens." },
  stop: { type: "() => void", description: "Ends it and hands the words to onComplete." },
  cancel: { type: "() => void", description: "Throws the words away. Also clears an error." },
};

export default {
  kind: "component",
  id: "voice-input",
  title: "Voice Input",
  description:
    "A microphone button for a prompt: speak, see that you are heard, and get text or sound.",
  category: "ai",
  keywords: [
    "dictation",
    "speech to text",
    "microphone",
    "push to talk",
    "voice message",
    "speech recognition",
    "transcription",
  ],
  imports: [
    "PromptInput",
    "PromptInputTextarea",
    "PromptInputToolbar",
    "VoiceInput",
    "VoiceInputBar",
    "VoiceInputButton",
    "useBrowserDictation",
    "usePromptInput",
  ],
  usage:
    "function Dictation() {\n  const { insertText } = usePromptInput();\n  const voice = useBrowserDictation({\n    onComplete: (words) => insertText(words, { spaced: true }),\n  });\n\n  return (\n    <VoiceInput {...voice} onStart={voice.start} onStop={voice.stop} onCancel={voice.cancel}>\n      <VoiceInputBar>\n        <PromptInputTextarea />\n      </VoiceInputBar>\n      <PromptInputToolbar>{voice.supported && <VoiceInputButton />}</PromptInputToolbar>\n    </VoiceInput>\n  );\n}\n\nexport function Prompt() {\n  return (\n    <PromptInput>\n      <Dictation />\n    </PromptInput>\n  );\n}",
  clientUsage: true,
  examples: [
    "voice-input-dictate",
    "voice-input-record",
    "voice-input-hold-to-talk",
    "voice-input-denied",
  ],
  exampleTitles: {
    "voice-input-dictate": "Dictate into a prompt",
    "voice-input-record": "Record for your own service",
    "voice-input-hold-to-talk": "Hold to talk",
    "voice-input-denied": "When the microphone is blocked",
  },
  notes: [
    {
      id: "which-hook",
      title: "The browser's recognition, or a recording",
      text: "`useBrowserDictation` gives text and needs no server, but not every browser can do it, and Firefox can't. Hide the button where `supported` is false. `useVoiceRecorder` works in every browser and gives you the sound, which your own service turns into text. Both have the same shape, so one can take the place of the other in VoiceInput.",
    },
    {
      id: "privacy",
      title: "Where the sound goes",
      text: "Some browsers send what is said to a service of their maker to recognise it. `useBrowserDictation` can't tell or change that, so say it near the button, and record for your own service where that isn't allowed.",
    },
    {
      id: "service",
      title: "While your service writes it down",
      text: 'Pass `state="transcribing"` from the moment you have the sound until the words are there. The button then waits, and the cross still cancels: leave the answer alone if it comes after that.',
      code: 'const [writing, setWriting] = useState(false);\nconst voice = useVoiceRecorder({\n  onComplete: async (sound) => {\n    setWriting(true);\n    try {\n      insertText(await transcribe(sound), { spaced: true });\n    } finally {\n      setWriting(false);\n    }\n  },\n});\n\n<VoiceInput {...voice} state={writing ? "transcribing" : voice.state} />',
    },
    {
      id: "hold",
      title: "Hold to talk",
      text: 'With `mode="hold"` letting go ends it, and letting go beside the button cancels it. A press shorter than 300 ms leaves it on until the next press, because many people can\'t hold a button down. A click from a screen reader does the same. Both modes look alike.',
    },
    {
      id: "bar",
      title: "The bar over the text",
      text: "Put the text into VoiceInputBar and the bar takes its place at the same height, or a little higher where a sentence needs more lines, while the text keeps its words and its caret, so that `insertText` puts the new words where people were. Without a text in it, the bar is a row that is there only while it listens.",
    },
  ],
  props: [
    { component: "VoiceInput", rows: rootProps },
    {
      component: "VoiceInputButton",
      rows: buttonProps,
      inherits: {
        text: "Also takes the other props of",
        label: "Icon Button",
        href: "/docs/components/icon-button/",
      },
    },
    { component: "VoiceInputBar", rows: barProps, inherits: renderNote("div") },
    { component: "useBrowserDictation", rows: options },
    { component: "What useBrowserDictation returns", rows: answers },
  ],
  variants: {
    axes: {
      variant: ["ghost", "default"],
      size: ["sm", "md", "lg"],
      state: ["idle", "asking", "recording", "paused", "transcribing", "error"],
    },
    except: [
      {
        when: { variant: ["default"], state: ["asking", "recording", "paused"] },
        why: "While it listens it is filled, whatever it was before.",
      },
    ],
  },
  exceptions: (["narrow", "rtl"] as const).map((check) => ({
    check,
    example: "variants",
    why: "Where a sentence has no room it fades out at its beginning, so that its end is there: what was just said.",
  })),
  keyboard: [
    { keys: "Enter or Space", action: "Begins on the button, and ends." },
    {
      keys: "Enter or Space, held",
      action: 'With mode="hold": listens until the key is let go.',
    },
    { keys: "Escape", action: "On the button or in the bar: cancels, if there is an onCancel." },
    { keys: "Tab", action: "To Cancel, Pause and Done in the bar." },
  ],
  accessibility:
    "The button changes its name, from “Dictate” to “Stop dictating”, and has no pressed state besides. That it listens, pauses, stops, can't hear anything or fails is announced; the words that run by and the time are not. The picture of the voice is hidden from screen readers. The bar is a group with a name. When it goes and had the focus, the focus goes to the text, or to the button where there is none. An error stands in words under the text, which can be used all the while.",
  motion:
    "The ring round the button and the waves follow the voice, without rendering. With reduced motion the ring stands still and the waves change four times a second.",
  size: {
    limit: 4200,
    why: "The button with its two modes, the bar and what both announce share one state.",
  },
} as const satisfies Item;
