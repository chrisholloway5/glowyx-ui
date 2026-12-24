import type { SendStopIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const sendStopIconProps: PropDocs<SendStopIconOwnProps> = {
  state: {
    type: '"send" | "voice" | "waiting" | "stop"',
    default: '"send"',
    description:
      "What a press does now: send, voice for a box that is still empty, waiting from sending to the first word, stop while the answer is written.",
  },
  arrow: {
    type: '"up" | "forward"',
    default: '"up"',
    description:
      "Where the arrow points. forward is the end of the line, which is on the left in right-to-left text.",
  },
  showRing: {
    type: "boolean",
    default: "true",
    description: "Shows a faint arc that turns round the square while an answer is written.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "send-stop-icon",
  title: "Send Stop Icon",
  description: "A send arrow that turns into a stop square while an answer is written.",
  category: "icons",
  keywords: ["send", "stop", "chat", "prompt", "microphone", "voice", "submit", "generating"],
  imports: ["Button", "SendStopIcon"],
  usage:
    'export function SendButton({ writing }: { writing: boolean }) {\n  return (\n    <Button size="icon" className="rounded-full" aria-label={writing ? "Stop" : "Send"}>\n      <SendStopIcon state={writing ? "stop" : "send"} />\n    </Button>\n  );\n}',
  examples: ["send-stop-icon-basic", "send-stop-icon-in-a-prompt", "send-stop-icon-with-a-word"],
  exampleTitles: { "send-stop-icon-in-a-prompt": "In a prompt" },
  notes: [
    {
      id: "states",
      title: "Which state when",
      text: "`voice` while the box is empty, if people can speak to it, and `send` as soon as there is text. `waiting` from the press until the first word of the answer, then `stop`. The arc of `waiting` goes on as the ring round the square, so nothing jumps when the first word comes.",
    },
    {
      id: "one-button",
      title: "One button for all of it",
      text: "Change the state of one icon in one button. A second button that takes the first one's place loses the focus, and whoever pressed Enter to send can't press it again to stop.",
    },
  ],
  props: [{ component: "SendStopIcon", rows: sendStopIconProps, inherits: svgNote }],
  variants: {
    axes: {
      state: ["send", "voice", "waiting", "stop"],
      arrow: ["up", "forward"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [
      {
        when: { state: ["voice", "waiting", "stop"], arrow: ["forward"] },
        why: "Only the state send has an arrow.",
      },
    ],
  },
  accessibility:
    "Hidden from screen readers. The button's name says what a press does: Send, Speak or Stop, and in waiting already Stop. Leave out aria-pressed: the button changes its job, it isn't switched on.",
  motion:
    "A drawing shrinks into the middle or sinks while the next one grows or rises, in 200 ms. The arc turns once a second in waiting and stop. It is CSS alone, so nothing plays when the page opens. With reduced motion changes are instant and the arc stands still.",
} as const satisfies Item;
