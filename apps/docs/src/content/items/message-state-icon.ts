import type { MessageStateIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const messageStateIconProps: PropDocs<MessageStateIconOwnProps> = {
  state: {
    type: '"sending" | "sent" | "delivered" | "read" | "failed"',
    default: '"sending"',
    description:
      "How far the message is: on its way to the server, there, on the other's device, read, or not sent.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "message-state-icon",
  title: "Message State Icon",
  description: "Ticks that tell whether a message was sent, delivered or read.",
  category: "icons",
  keywords: ["read receipt", "double tick", "seen", "chat", "delivered", "check marks"],
  imports: ["MessageStateIcon"],
  usage:
    'export function Receipt({ read }: { read: boolean }) {\n  return (\n    <p className="flex items-center gap-1 text-xs">\n      18:02\n      <MessageStateIcon\n        size="sm"\n        state={read ? "read" : "delivered"}\n        label={read ? "Read" : "Delivered"}\n      />\n    </p>\n  );\n}',
  examples: ["message-state-icon-basic", "message-state-icon-chat", "message-state-icon-sending"],
  notes: [
    {
      id: "read",
      title: "Read without a colour",
      text: "In many chats two grey ticks turn blue, which some people can't see. Here the ticks of a message that was read stand in a filled pill. Add a colour if you like: the state is on the icon as `data-state`.",
      code: '<MessageStateIcon state={state} className="data-[state=read]:text-info" />',
    },
    {
      id: "one-element",
      title: "Keep it in its place",
      text: "The second tick slides out from behind the first only when the same icon goes from one state to the next. Give each message a key that stays the same when the server confirms it.",
    },
    {
      id: "aloud",
      title: "Saying it aloud",
      text: 'The icon announces nothing. Tell people when a message could not be sent, in an element with role="status", and leave out the other steps: nobody wants to hear three sentences for each message.',
    },
  ],
  props: [{ component: "MessageStateIcon", rows: messageStateIconProps, inherits: svgNote }],
  variants: {
    axes: {
      state: ["sending", "sent", "delivered", "read", "failed"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [],
  },
  accessibility:
    "Hidden from screen readers. In a chat no word stands beside it, so say the state in label, in the reader's language. Each state has a shape of its own and needs no colour. The ticks aren't turned round in right-to-left text.",
  motion:
    "The clock fades and the tick draws itself, the second tick slides out from behind the first, and a pill fills the room behind both, each within 300 ms. States that are skipped aren't played. Going back is instant, and so is every change with reduced motion. It is CSS alone, and nothing plays for a state the page opens with.",
} as const satisfies Item;
