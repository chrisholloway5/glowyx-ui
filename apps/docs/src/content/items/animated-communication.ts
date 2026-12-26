import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";

export default {
  kind: "icon",
  id: "animated-communication",
  title: "Animated Communication",
  description: "Bells, mail, messages, phones and mentions that call for attention.",
  category: "icons",
  keywords: ["ringing bell", "email", "chat", "typing", "call", "at sign", "announcement", "inbox"],
  imports: ["AnimatedBellIcon"],
  usage:
    'export function Alerts({ unread }: { unread: number }) {\n  return (\n    <p role="status" className="flex items-center gap-2">\n      <AnimatedBellIcon playKey={unread} />\n      {unread} unread messages\n    </p>\n  );\n}',
  examples: [
    "animated-communication-basic",
    "animated-communication-new-message",
    "animated-communication-contact",
  ],
  exampleTitles: {
    "animated-communication-new-message": "When a message comes",
    "animated-communication-contact": "Ways to get in touch",
  },
  notes: [
    {
      id: "which",
      title: "The ten icons",
      text: "`AnimatedBellIcon`, `AnimatedMailIcon`, `AnimatedMessageIcon`, `AnimatedMessageTypingIcon`, `AnimatedPhoneIcon`, `AnimatedPhoneIncomingIcon`, `AnimatedAtSignIcon`, `AnimatedMegaphoneIcon`, `AnimatedInboxIcon` and `AnimatedReplyIcon`. Each is an export of its own, and an app carries only those it imports.",
    },
    {
      id: "new",
      title: "Something new has come",
      text: "Give `playKey` the count. The icon moves once each time it changes, and not when the page opens. Five messages in one second make one ring, not five on top of each other. It also moves when the count goes down: to leave that out, give it the highest count so far or the newest message's id.",
      code: "<AnimatedBellIcon playKey={newest.id} />",
    },
    {
      id: "again",
      title: "A bell that rings on and on",
      text: 'A bell that rings until somebody looks keeps people from reading. What moves by itself for more than five seconds needs a way to stop it (WCAG 2.2.2). For a call that waits for an answer, give `AnimatedPhoneIcon` `repeat="infinite"` and end it with `stop()` from `actionsRef` when it is answered or declined.',
    },
  ],
  props: [{ component: "Every icon", rows: animatedIconRows, inherits: svgNote }],
  variants: {
    axes: {
      icon: [
        "bell",
        "mail",
        "message",
        "message-typing",
        "phone",
        "phone-incoming",
        "at-sign",
        "megaphone",
        "inbox",
        "reply",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
    except: [
      {
        when: { icon: ["at-sign", "reply"], look: ["duotone"] },
        why: "They are made of open lines and have no closed shape to tint.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers. A bell that rings tells nobody who can\'t see it that a message has come, so write the count in a line with `role="status"`. Give the icon a label only where it stands alone. Reply turns round in right-to-left text.',
  motion:
    "The bell swings from its top with the clapper behind it, the envelope's flap lifts, the bubble grows out of its tail and the receiver shakes. It takes 0.45 to 0.9 seconds and happens once, by the browser's own animations. With reduced motion the icon stands still.",
  size: {
    limit: 1_900,
    why: "It is ten drawings with their movements. An app carries only those it imports.",
  },
} as const satisfies Item;
