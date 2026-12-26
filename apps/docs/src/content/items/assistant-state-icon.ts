import type { AssistantStateIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const assistantStateIconProps: PropDocs<AssistantStateIconOwnProps> = {
  state: {
    type: '"idle" | "listening" | "thinking" | "speaking" | "waiting" | "error"',
    default: '"idle"',
    description:
      "What the assistant is doing: it rests, listens, thinks, speaks, waits for an answer, or something went wrong.",
  },
  level: {
    type: "number",
    description:
      "How loud the voice is that it hears or speaks with, from 0 to 1. Left out, the icon moves by itself while it listens or speaks.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "assistant-state-icon",
  title: "Assistant State Icon",
  description: "One sign for an assistant that rests, listens, thinks, speaks or needs you.",
  category: "icons",
  keywords: ["ai", "chatbot", "agent", "voice", "listening", "thinking", "status", "spark"],
  imports: ["AssistantStateIcon"],
  usage:
    'export function AssistantLine({ isBusy }: { isBusy: boolean }) {\n  return (\n    <p role="status" className="flex items-center gap-2">\n      <AssistantStateIcon state={isBusy ? "thinking" : "idle"} />\n      {isBusy ? "Thinking" : "Ready"}\n    </p>\n  );\n}',
  examples: [
    "assistant-state-icon-basic",
    "assistant-state-icon-conversation",
    "assistant-state-icon-agents",
    "assistant-state-icon-level",
    "assistant-state-icon-voice",
  ],
  exampleTitles: {
    "assistant-state-icon-agents": "Several agents at work",
    "assistant-state-icon-conversation": "Through a conversation",
    "assistant-state-icon-level": "As loud as you say",
    "assistant-state-icon-voice": "Follows your voice",
  },
  notes: [
    {
      id: "loudness",
      title: "Following a voice",
      text: "Pass `level` from Use Audio Level, or from what your speech service reports. The bars rise with it while it listens, and the waves go further out while it speaks. Keep the level in a small component around the icon, so that nothing else is drawn anew with every sound.",
      code: 'const audio = useAudioLevel(microphone);\nconst [level, setLevel] = useState(0);\nuseEffect(() => audio.subscribe(setLevel), [audio]);\n\n<AssistantStateIcon state="listening" level={level} />',
    },
    {
      id: "words",
      title: "Words beside it",
      text: 'Say in words what goes on, above all when it waits for somebody: "Shall I book the table?" tells more than a dot. Give the text `role="status"`, and screen readers read out each change.',
    },
    {
      id: "larger",
      title: "In a line of text or on a stage",
      text: "This icon is for a line of text, a list or a button. Where the voice is all there is to see, take Voice Orb. For the button that sends a message and stops the answer, take Send Stop Icon.",
    },
  ],
  props: [{ component: "AssistantStateIcon", rows: assistantStateIconProps, inherits: svgNote }],
  variants: {
    axes: {
      state: ["idle", "listening", "thinking", "speaking", "waiting", "error"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [],
  },
  accessibility:
    "Hidden from screen readers, so put the state in words beside it. Where it stands alone, say it in label. Each state has a shape of its own and needs no colour. Nothing is announced when the state changes.",
  motion:
    "The spark parts into three lines that bend to the next state in 250 ms. Older browsers that can't move the line of a path show it at once. While it listens, thinks or speaks they go on moving, and with level they follow that alone. With reduced motion nothing moves by itself, every change is there at once, and the bars take each level as it comes.",
} as const satisfies Item;
