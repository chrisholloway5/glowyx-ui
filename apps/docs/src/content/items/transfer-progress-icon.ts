import type { TransferProgressIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const transferProgressIconProps: PropDocs<TransferProgressIconOwnProps> = {
  state: {
    type: '"idle" | "waiting" | "running" | "paused" | "done" | "failed"',
    default: '"idle"',
    description: "How far the transfer is.",
  },
  value: {
    type: "number",
    description:
      "How much has arrived, from 0 to 1. Left out, or not a number, a quarter of the ring turns. A lower value than before is passed over until the state changes.",
  },
  kind: {
    type: '"download" | "upload" | "cloud"',
    default: '"download"',
    description: "What is drawn before it starts. cloud is a download too.",
  },
  inside: {
    type: '"arrow" | "stop" | "percent"',
    default: '"stop"',
    description:
      "What stands in the ring while it runs: the arrow, a square to stop it, or the percentage. percent needs a size of 32 or more and a value. Without them the square is drawn.",
  },
  colored: {
    type: "boolean",
    default: "true",
    description:
      "Uses the brand's colour while it runs, and the status colours at the end. false keeps the colour of the text around it, as inside a filled button.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "transfer-progress-icon",
  title: "Transfer Progress Icon",
  description: "A download or upload arrow that fills a ring and ends in a tick.",
  category: "icons",
  keywords: ["download", "upload", "file", "progress ring", "cancel", "retry", "cloud"],
  imports: ["Button", "TransferProgressIcon"],
  usage:
    'export function CancelButton({ received, total }: { received: number; total: number }) {\n  return (\n    <Button variant="ghost" size="icon" aria-label="Cancel the download">\n      <TransferProgressIcon state="running" value={received / total} />\n    </Button>\n  );\n}',
  examples: [
    "transfer-progress-icon-basic",
    "transfer-progress-icon-file-row",
    "transfer-progress-icon-kinds",
    "transfer-progress-icon-percent",
  ],
  notes: [
    {
      id: "saved",
      title: "All of it is there, but not yet done",
      text: 'With a `value` of 1 the ring keeps a small gap, because a file that has arrived isn\'t saved yet. Set `state="done"` when it is: the ring closes and the tick draws itself.',
    },
    {
      id: "backwards",
      title: "Numbers that go down",
      text: "Some servers report less than before after they have sent a part again. The ring stays where it was until the number is higher. For a new start, change the state first, for example to `waiting`.",
    },
    {
      id: "which",
      title: "This one or Task Status Icon",
      text: "This icon is for a file that people start and stop. For work in general, such as the steps of a build, use Task Status Icon, which also has a warning.",
    },
  ],
  props: [
    { component: "TransferProgressIcon", rows: transferProgressIconProps, inherits: svgNote },
  ],
  variants: {
    axes: {
      state: ["idle", "waiting", "running", "paused", "done", "failed"],
      kind: ["download", "upload", "cloud"],
      inside: ["stop", "arrow"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { state: ["idle", "waiting", "paused", "done", "failed"], inside: ["arrow"] },
        why: "What stands in the ring is a choice only while it runs.",
      },
      {
        when: { state: ["paused", "done", "failed"], kind: ["upload", "cloud"] },
        why: "The arrow has gone by then, so every kind looks the same.",
      },
      {
        when: { state: ["running"], inside: ["stop"], kind: ["upload", "cloud"] },
        why: "With a square in the ring every kind looks the same.",
      },
      {
        when: { state: ["waiting", "running"], kind: ["cloud"] },
        why: "In the ring it is the arrow of a download.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers, the percentage too. The button around it is named after what a press does now: Download, Cancel, Try again, Open. Put how far it is in words beside it, or use a Progress, and say the end once in an element with role="status". Each state has a shape of its own, so nobody has to tell the colours apart.',
  motion:
    "While it waits, a faint ring turns once in three seconds. Without a value, a quarter of the ring turns once a second. The ring fills over 200 ms, and at the end it closes and the tick draws itself. All of it is CSS, and nothing plays for a state the page opens with but the turning. With reduced motion nothing turns and every change is instant.",
  size: {
    limit: 2_100,
    why: "It holds the drawings of six states and three kinds and the times of every change between them, and it stands in for a spinner and five icons.",
  },
} as const satisfies Item;
