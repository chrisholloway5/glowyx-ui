import type { PlayPauseIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const playPauseIconProps: PropDocs<PlayPauseIconOwnProps> = {
  on: onRow("Something plays, so the icon shows the bars."),
  to: {
    type: '"pause" | "stop"',
    default: '"pause"',
    description: "What the triangle turns into: two bars, or a square for what can't be paused.",
  },
  look: {
    type: '"solid" | "line"',
    default: '"solid"',
    description: "Filled shapes, or outlines as thick as weight says.",
  },
  framed: {
    type: "boolean",
    default: "false, or true with a progress",
    description: "Draws a circle around it.",
  },
  progress: {
    type: "number",
    description:
      "How much has been played, from 0 to 1, drawn on the circle from the top. Numbers outside are cut off, and NaN, which a clip gives before its length is known, draws an empty circle.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "play-pause-icon",
  title: "Play Pause Icon",
  description: "A play triangle that turns into two pause bars.",
  category: "icons",
  keywords: ["play", "pause", "stop", "player", "audio", "video", "progress ring"],
  imports: ["Button", "PlayPauseIcon"],
  usage:
    'export function PlayButton({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {\n  return (\n    <Button size="icon" aria-label={playing ? "Pause" : "Play"} onClick={onToggle}>\n      <PlayPauseIcon on={playing} />\n    </Button>\n  );\n}',
  clientUsage: true,
  picture: { example: "play-pause-icon-looks" },
  examples: [
    "play-pause-icon-basic",
    "play-pause-icon-progress",
    "play-pause-icon-stop",
    "play-pause-icon-looks",
  ],
  notes: [
    {
      id: "which",
      title: "Which of the two",
      text: "`on` says what is happening, and the icon shows what a press will do. While music plays, `on` is true and the icon shows the bars.",
    },
    {
      id: "name",
      title: "A name or a state, not both",
      text: 'Let the button\'s name change from "Play" to "Pause", as in the examples, or keep the name "Play" and set `aria-pressed`. With both, a screen reader says "Pause, pressed", which means the opposite of what is going on. With `aria-pressed` the icon follows the button and needs no `on`.',
      code: '<Button size="icon" aria-label="Play" aria-pressed={playing} onClick={toggle}>\n  <PlayPauseIcon />\n</Button>',
    },
    {
      id: "events",
      title: "Follow the player, not the press",
      text: "Set `on` from the `play` and `pause` events of an audio or video element. A browser may refuse to start, and a headset or the lock screen can pause it without a press on your button.",
    },
  ],
  props: [{ component: "PlayPauseIcon", rows: playPauseIconProps, inherits: svgNote }],
  variants: {
    axes: {
      to: ["pause", "stop"],
      look: ["solid", "line"],
      framed: [false, true],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["off", "on"],
    },
    except: [
      {
        when: { state: ["off"], to: ["stop"] },
        why: "The triangle is the same whatever it turns into.",
      },
      {
        when: { look: ["solid"], framed: [false], weight: ["light", "bold"] },
        why: "A filled shape without a circle has no line that a weight could change.",
      },
    ],
  },
  accessibility:
    "Hidden from screen readers: the button carries the name. Play points to the right in right-to-left text too, as on every player. The circle shows the progress to the eye only, so write the time beside it or give the player a slider.",
  motion:
    "The triangle parts into the bars in 200 ms, as one shape, and goes back from where it is when interrupted. It is CSS alone, so nothing plays when the page opens. With reduced motion the change is instant.",
} as const satisfies Item;
