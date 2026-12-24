import type { RepeatModeIconOwnProps, ShuffleToggleIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs, PropRow } from "../types.ts";

const showDot: PropRow = {
  type: "boolean",
  default: "true",
  description:
    "Puts a small point under the drawing while it is on, for people who can't see a colour. Without it the drawing stands a little lower, in the middle.",
};

const repeatModeIconProps: PropDocs<RepeatModeIconOwnProps> = {
  mode: {
    type: '"off" | "all" | "one"',
    default: '"off"',
    description: "What is played again: nothing, the whole list or this one song.",
  },
  showDot,
  ...stateIconRows,
};

const shuffleToggleIconProps: PropDocs<ShuffleToggleIconOwnProps> = {
  on: onRow("The list is shuffled, so the arrows cross."),
  showDot,
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "repeat-mode-icon",
  title: "Repeat Mode Icon",
  description: "Shows whether a player repeats nothing, the whole list or one song.",
  category: "icons",
  keywords: ["loop", "shuffle", "music", "player", "playlist", "random"],
  imports: ["Button", "RepeatModeIcon"],
  usage:
    'export function RepeatButton({ mode, onClick }: {\n  mode: "off" | "all" | "one";\n  onClick: () => void;\n}) {\n  return (\n    <Button variant="ghost" size="icon" aria-label={"Repeat: " + mode} onClick={onClick}>\n      <RepeatModeIcon mode={mode} />\n    </Button>\n  );\n}',
  clientUsage: true,
  examples: ["repeat-mode-icon-basic", "repeat-mode-icon-player"],
  notes: [
    {
      id: "colour",
      title: "Adding a colour",
      text: "The icons take the colour of the text. Give the one that is on a colour with `className` if you like, but keep the point: many people can't tell a violet arrow from a grey one.",
    },
    {
      id: "strength",
      title: "On text that is grey already",
      text: "While they are off, the lines have 60% of the text's colour. That is easy to see in the page's own text colour, but too faint in `text-muted-foreground`.",
    },
  ],
  props: [
    { component: "RepeatModeIcon", rows: repeatModeIconProps, inherits: svgNote },
    { component: "ShuffleToggleIcon", rows: shuffleToggleIconProps, inherits: svgNote },
  ],
  variants: {
    axes: {
      icon: ["repeat-off", "repeat-all", "repeat-one", "shuffle-off", "shuffle-on"],
      showDot: [true, false],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [
      {
        when: { icon: ["repeat-off", "shuffle-off"], showDot: [false] },
        why: "There is a point only while something is on.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers. The shuffle button has `aria-pressed`. Repeat has three states, which `aria-pressed` can\'t say, so name its button after the state, "Repeat: all", and say the new one in an element with role="status". The arrows stay as they are in right-to-left text.',
  motion:
    "The 1 grows from the middle and the lines of the shuffle arrows turn across each other, in a fifth of a second at most. Nothing plays when the page opens. With reduced motion the change is instant.",
} as const satisfies Item;
