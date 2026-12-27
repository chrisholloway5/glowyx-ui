import type { ChartPlayerOwnProps, ChartPlayerState, UseChartPlayerOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const options = {
  steps: {
    type: "readonly (string | number)[]",
    description:
      "The steps in their order, each only once. When they change, the current one is kept by its value; if it has gone, the one before it is taken.",
  },
  step: {
    type: "number",
    description: "The place of the current step in steps, when you hold it.",
  },
  defaultStep: { type: "number", default: "0", description: "The place it begins at." },
  onStepChange: { type: "(step) => void", description: "Called with the place of each new step." },
  playing: { type: "boolean", description: "Whether it plays, when you hold it." },
  defaultPlaying: {
    type: "boolean",
    default: "false",
    description: "Starts by itself, but not for people who ask for reduced motion.",
  },
  onPlayingChange: {
    type: "(playing) => void",
    description: "Called when it starts and when it stops, also at the last step.",
  },
  speed: { type: "number", description: "Steps for each second, when you hold it." },
  defaultSpeed: { type: "number", default: "1", description: "The speed it begins with." },
  onSpeedChange: { type: "(speed) => void", description: "Called when another speed is chosen." },
  loop: {
    type: "boolean",
    default: "false",
    description: "Begins again after the last step. Without it, it stops there and offers Restart.",
  },
  glide: {
    type: "boolean",
    default: "false",
    description:
      "Moves position between the steps while it plays. Your component then renders with every frame.",
  },
} satisfies PropDocs<UseChartPlayerOptions>;

const state = {
  steps: { type: "readonly Step[]", description: "The steps you gave." },
  step: {
    type: "number",
    description: "The place of the current step. Write the numbers of this one.",
  },
  position: {
    type: "number",
    description:
      "The same, or with glide a number between two steps on the way. Draw the marks here. With reduced motion it is always whole.",
  },
  playing: { type: "boolean", description: "Whether it plays." },
  ended: { type: "boolean", description: "Whether it has stopped at the last step." },
  speed: { type: "number", description: "Steps for each second." },
  play: { type: "() => void", description: "Plays on, or from the start after the last step." },
  pause: { type: "() => void", description: "Stops where it is." },
  restart: { type: "() => void", description: "Plays from the first step." },
  setStep: { type: "(step) => void", description: "Pauses, and goes to a step." },
  setSpeed: { type: "(speed) => void", description: "Changes the speed and keeps the place." },
  ref: {
    type: "RefObject<HTMLDivElement>",
    description:
      "For the element around chart and player: out of view it rests. Without it, the player's own place counts.",
  },
} satisfies PropDocs<ChartPlayerState>;

const playerProps = {
  player: { type: "ChartPlayerState", description: "What useChartPlayer returns." },
  label: { type: "string", description: 'Names the player and its slider, such as "Year".' },
  formatStep: {
    type: "(step) => string",
    default: "the step as it is",
    description: "Writes a step, for the date and for screen readers.",
  },
  speeds: {
    type: "readonly number[]",
    description: "Speeds to choose from, in steps for each second. Without it there is no choice.",
  },
  formatSpeed: { type: "(speed) => string", default: '"2×"', description: "Writes a speed." },
  placement: {
    type: '"below" | "above"',
    default: '"below"',
    description:
      "Where it stands. Below the chart the date is at the end of the row, and above it the date is a headline.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of button and date." },
  playLabel: { type: "string", default: '"Play"', description: "The button's name at rest." },
  pauseLabel: { type: "string", default: '"Pause"', description: "Its name while it plays." },
  restartLabel: { type: "string", default: '"Restart"', description: "Its name at the end." },
  speedLabel: { type: "string", default: '"Speed"', description: "Names the choice of a speed." },
} satisfies PropDocs<ChartPlayerOwnProps>;

export default {
  kind: "chart",
  id: "chart-player",
  title: "Chart Player",
  description: "Plays a chart through time: a play button, a slider and the date, large.",
  category: "charts",
  keywords: ["timeline", "animation", "time slider", "play button", "bubble chart", "bar race"],
  imports: ["ChartPlayer", "LineChart", "useChartPlayer"],
  usage:
    'const years = [2023, 2024, 2025];\nconst rows = [\n  { month: "Jan", 2023: 12, 2024: 18, 2025: 25 },\n  { month: "Feb", 2023: 15, 2024: 17, 2025: 28 },\n];\n\nexport function OrdersOverTime() {\n  const player = useChartPlayer({ steps: years });\n  const year = years[player.step] ?? 2025;\n  const data = rows.map((row) => ({ month: row.month, orders: row[year as 2025] }));\n\n  return (\n    <div ref={player.ref}>\n      <LineChart\n        data={data}\n        index="month"\n        series={[{ key: "orders", label: "Orders" }]}\n        label="Orders"\n      />\n      <ChartPlayer player={player} label="Year" />\n    </div>\n  );\n}',
  clientUsage: true,
  examples: [
    "chart-player-basic",
    "chart-player-speeds",
    "chart-player-controlled",
    "chart-player-map",
  ],
  picture: { example: "chart-player-speeds" },
  props: [
    { component: "ChartPlayer", rows: playerProps, inherits: renderNote("div") },
    { component: "useChartPlayer options", rows: options },
    { component: "useChartPlayer result", rows: state },
  ],
  variants: {
    axes: {
      placement: ["below", "above"],
      size: ["sm", "md"],
      state: ["paused", "playing", "ended"],
    },
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "The hook says which step shows, and you give the rows of that step to any chart. Fix the ends of its axes: with a scale of its own in each step nothing would seem to move. In Lollipop Chart or Area Chart a line that is always there does it, such as a goal in `annotations`. Put `ref` on the element around both, so that it rests as soon as neither is in view.",
    },
    {
      id: "glide",
      title: "Between two steps",
      text: "Charts move to new rows by themselves, which is enough for one or two steps a second. With `glide` you draw each frame at `position`: 3.25 is a quarter of the way from the fourth step to the fifth. Values on the way are a drawing, not data. Let texts, such as the chart's name or a number in a label, say those of `step`.",
      code: "const [from, to] = [rows[Math.floor(position)], rows[Math.ceil(position)]];\nconst x = from.x + (to.x - from.x) * (position % 1);",
    },
    {
      id: "frames",
      title: "Time",
      text: "It runs on the browser's frames. In a hidden tab, out of view, and in a part of the page that is paused, it rests and goes on where it was.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the button, then to the slider, then to the speed." },
    { keys: "Enter or Space", action: "On the button, plays, pauses or restarts." },
    { keys: "Arrow keys", action: "On the slider, pause and go to the next or the previous step." },
    { keys: "Page Up or Page Down", action: "On the slider, go ten steps on or back." },
    { keys: "Home or End", action: "On the slider, go to the first or the last step." },
  ],
  accessibility:
    "It is a group named by label. Play and Pause are one button whose name changes. The slider reads the step as text. While it plays nothing is announced, and when it stops the step is said once. It never starts by itself unless you ask for it, and always has a button that stops it.",
  motion:
    "With reduced motion it doesn't start by itself. When somebody presses Play it goes in whole steps, at most one in two seconds.",
  variables: [
    {
      name: "--glowyx-chart-player-track-height",
      default: "0.25rem",
      description: "How thick the track is.",
      part: "chart-player-track",
    },
    {
      name: "--glowyx-chart-player-thumb-size",
      default: "1rem",
      description: "How large the thumb is.",
      part: "chart-player-thumb",
    },
    {
      name: "--glowyx-chart-player-fill",
      type: "color",
      default: "var(--primary)",
      description:
        "The part of the track that has played, with its light, and the edge of the thumb.",
      part: ["chart-player-range", "chart-player-thumb"],
    },
  ],
} as const satisfies Item;
