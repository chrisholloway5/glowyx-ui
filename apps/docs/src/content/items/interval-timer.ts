import type { IntervalTimerOwnProps, IntervalTimerPlanOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const planned = {
  phases: {
    type: "IntervalTimerPhase[]",
    description:
      "What one round is made of: { id, label, seconds, tone?, description?, only? }. The seconds are whole. only is “first” for a warm-up, “last” for what ends it all, and “between” for a rest that nobody needs after the last round.",
  },
  rounds: { type: "number", default: "1", description: "How often it is gone through." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of times. Without it, the reader's own.",
  },
  labels: {
    type: "Partial<IntervalTimerLabels>",
    description:
      "Your own words: countIn, done, start, pause, resume, reset, previous, skip and last, and the functions round, left, next, plan, begins and paused.",
  },
} as const;

const timerRows: PropDocs<IntervalTimerOwnProps> = {
  ...planned,
  countIn: {
    type: "number",
    default: "5",
    description: "The seconds to get ready before the first phase. 0 for none.",
  },
  running: {
    type: "boolean",
    description: "Whether it runs. Use with onRunningChange to control it.",
  },
  defaultRunning: {
    type: "boolean",
    default: "false",
    description: "Whether it starts by itself. It stays silent until somebody presses something.",
  },
  onRunningChange: {
    type: "(running: boolean, details) => void",
    description:
      'Runs when it starts and stops. details.reason is "start", "pause", "reset" or "end".',
  },
  onPhaseChange: {
    type: "(phase: IntervalTimerPhase | null, details) => void",
    description:
      'Runs when another phase begins; null are the seconds to get ready. details has the round and the reason: "time", "skip" or "reset". After a sleep it runs once, for the phase it is now.',
  },
  onEnd: {
    type: "(details: { overBy: number }) => void",
    description: "Runs at the end of the last phase. overBy says how many seconds ago that was.",
  },
  onStateChange: {
    type: "(state: TimerState) => void",
    description:
      "Runs when it starts, stops, skips, is reset or ends, with { startedAt, elapsed }. Keep this, and it can go on after a reload.",
  },
  defaultState: {
    type: "{ startedAt: string | null, elapsed: number }",
    description: "What onStateChange gave. It is only read at the start.",
  },
  cues: {
    type: "{ sound?, speak?, vibrate? }",
    default: "{ sound: true }",
    description:
      "How a change is told besides the card. sound takes true, or the addresses of your own: { tick, phase, end }.",
  },
  keepAwake: {
    type: "boolean",
    default: "true",
    description: "Keeps the screen on while it runs, where the browser can.",
  },
  size: {
    type: '"md" | "lg" | "full"',
    default: '"md"',
    description: "full fills the place it stands in, to be read across a room.",
  },
};

const planRows: PropDocs<IntervalTimerPlanOwnProps> = {
  ...planned,
  countIn: { type: "number", default: "0", description: "The seconds to get ready." },
  elapsed: {
    type: "number",
    description:
      "The seconds that have passed, from the start of the whole. Without it, all phases are filled.",
  },
  running: {
    type: "boolean",
    default: "false",
    description: "Lets the current phase grow evenly from second to second.",
  },
};

const div = {
  text: "It takes the props of",
  label: "a div",
  href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
} as const;

export default {
  kind: "component",
  id: "interval-timer",
  title: "Interval Timer",
  description: "Runs through rounds of work and rest, and shows and says what comes next.",
  category: "dates",
  keywords: ["hiit", "tabata", "workout timer", "rounds", "circuit training", "pomodoro", "emom"],
  imports: ["IntervalTimer"],
  usage:
    '<IntervalTimer\n  rounds={8}\n  phases={[\n    { id: "work", label: "Work", seconds: 40, tone: "brand" },\n    { id: "rest", label: "Rest", seconds: 20 },\n  ]}\n/>',
  examples: [
    "interval-timer-basic",
    "interval-timer-plan",
    "interval-timer-cues",
    "interval-timer-list",
  ],
  exampleTitles: {
    "interval-timer-plan": "Warm-up, rounds and cool-down",
    "interval-timer-cues": "Tones, a voice and vibration",
    "interval-timer-list": "The plan alone",
  },
  notes: [
    {
      id: "clock",
      title: "It can't fall behind",
      text: "The time comes from the clock, not from counted ticks. In a hidden tab the tones go on as well as the browser lets them. After a sleep it is in the phase it would have reached, and doesn't ring for those that have gone by.",
    },
    {
      id: "sounds",
      title: "Sounds",
      text: "Browsers keep a page silent until somebody has pressed something, and pressing Start is enough. The tones are made on the page, as `data:` addresses: where your content security policy has a `connect-src`, allow `data:` there, or give files of your own. A phone that is set to silent may stay silent, so a tone is never the only sign.",
      code: '<IntervalTimer cues={{ sound: { tick: "/tick.mp3", phase: "/go.mp3" }, vibrate: true }} … />',
    },
    {
      id: "reload",
      title: "Going on after a reload",
      text: "Phones throw pages out of memory. Keep what `onStateChange` gives, and pass it back as `defaultState`: a timer that ran goes on running.",
    },
    {
      id: "timer",
      title: "One length only",
      text: "For a single time that runs up or down, take Timer.",
    },
  ],
  props: [
    { component: "IntervalTimer", rows: timerRows, inherits: div },
    { component: "IntervalTimerPlan", rows: planRows, inherits: div },
  ],
  variants: {
    axes: {
      size: ["md", "lg", "full"],
      state: ["ready", "running", "paused", "done"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves between the buttons." },
    { keys: "Enter or Space", action: "Presses the button. No key works for the whole page." },
  ],
  accessibility:
    "The time has the role timer: screen readers read it in words when they come to it, and aren't told each second. Each phase is said politely as it begins, with its length and the round, and so are a pause and the end. With `speak`, people with a screen reader hear the name twice, so let them switch it off. The last three seconds are three dots that go one by one, and the current phase is a thicker part of the plan, so neither needs colour or sound. The plan is an image with its rounds and its length as a name. Say what it is for with an aria-label.",
  motion:
    "The current phase grows evenly from second to second, and the card changes its colour softly. With reduced motion both go in steps.",
  exceptions: [
    {
      check: "reduced-motion",
      example: "variants",
      why: "The running timers go on once a second, as the time in them does: in steps, without sliding.",
    },
  ],
  size: {
    limit: 4000,
    why: "The timer, its plan, and four ways to tell of a change, each held back until it may be heard.",
  },
  variables: [
    {
      name: "--glowyx-interval-timer-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
    {
      name: "--glowyx-interval-timer-pad",
      default: "1.25rem",
      description: "The space inside it.",
    },
  ],
} as const satisfies Item;
