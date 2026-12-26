import type { TimerOwnProps, UseTimerReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const own: PropDocs<TimerOwnProps> = {
  mode: {
    type: '"up" | "down"',
    default: '"up"',
    description: "Counts what has passed, or what is left of duration.",
  },
  duration: {
    type: "number",
    description:
      "How many seconds it runs. Running down it is needed; running up it goes on without an end when it is left out.",
  },
  variant: {
    type: '"text" | "ring" | "compact"',
    default: '"text"',
    description:
      "A large time, one with a ring around it, or a small one with icon buttons in one row.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the time and of the buttons.",
  },
  interval: {
    type: '"second" | "tenth"',
    default: '"second"',
    description:
      "How finely it is shown. With reduced motion tenths show only while it stands still.",
  },
  running: {
    type: "boolean",
    description: "Whether it runs. Use with onRunningChange to control it.",
  },
  defaultRunning: {
    type: "boolean",
    default: "false",
    description: "Whether it starts by itself.",
  },
  onRunningChange: {
    type: "(running: boolean, details) => void",
    description:
      'Runs when it starts and stops. details.reason is "start", "pause", "reset" or "end".',
  },
  onEnd: {
    type: "(details: { overBy: number }) => void",
    description:
      "Runs once when the time is over. overBy says how many seconds ago that was: a sleeping computer is late.",
  },
  overrun: {
    type: "boolean",
    default: "false",
    description: "Goes on after the end and shows by how much, as in +0:12.",
  },
  startedAt: {
    type: "string | number | Date | null",
    description:
      "The moment since which it runs, as onStateChange gave it, or from your server. It follows when this changes.",
  },
  elapsed: {
    type: "number",
    default: "0",
    description:
      "The seconds that had passed before startedAt, or altogether. It follows when this changes.",
  },
  defaultLaps: {
    type: "readonly number[]",
    description: "The laps at the start, each as the seconds that had passed at its end.",
  },
  onStateChange: {
    type: "(state: TimerState) => void",
    description:
      "Runs when it starts, stops, is reset or ends, and with each lap, with { startedAt, elapsed, running, laps }. Keep this, and it can go on after a reload.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, for the HTML of a timer with startedAt. Without it the time shows in the browser.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of what screen readers say. Without it, the reader's own.",
  },
  labels: {
    type: "Partial<TimerLabels>",
    description:
      "Your own words: start, pause, resume, reset, lap, laps, time, total, fastest, slowest, finished and minuteLeft, and the functions started(time), paused(time) and over(time).",
  },
  children: {
    type: "ReactNode",
    description: "The parts. Without it, the time, and the buttons to start and to reset.",
  },
};

const timer: PropDocs<UseTimerReturn> = {
  mode: { type: '"up" | "down"', description: "Which way it runs." },
  duration: { type: "number | null", description: "In seconds. null when it has no end." },
  status: {
    type: '"idle" | "running" | "paused" | "finished"',
    description: "What it does at the moment.",
  },
  running: { type: "boolean", description: "Whether it runs." },
  finished: {
    type: "boolean",
    description: "Whether the time is over. With overrun it may still be running.",
  },
  elapsed: {
    type: "number | null",
    description:
      "Whole seconds that have passed. null on a server that isn't told the time with now.",
  },
  remaining: {
    type: "number | null",
    description: "Whole seconds that are left, 0 only at the end. null when it has no end.",
  },
  overBy: { type: "number", description: "Whole seconds since the end, with overrun." },
  laps: {
    type: "readonly TimerLapTime[]",
    description: "The laps, first to last: { number, time, total, rank }.",
  },
  getElapsed: {
    type: "() => number",
    description:
      "The seconds that have passed right now, with fractions. For events and animation frames.",
  },
  start: {
    type: "() => void",
    description: "Starts it, or goes on. At the end it begins anew.",
  },
  pause: { type: "() => void", description: "Stops it and keeps the time." },
  reset: {
    type: "() => void",
    description: "Stops it, and takes the time and the laps back to the start.",
  },
  lap: { type: "() => void", description: "Ends a lap, while it runs." },
  event: {
    type: "{ type, elapsed } | null",
    description:
      'What happened last, for a live region of your own: "started", "paused", "finished" or "minute-left".',
  },
};

const button = {
  text: "Takes every prop of",
  label: "Button",
  href: "/docs/components/button/",
};

export default {
  kind: "component",
  id: "timer",
  title: "Timer",
  description: "A stopwatch or a set time that runs down, with start, pause and laps.",
  category: "dates",
  keywords: ["stopwatch", "countdown timer", "pomodoro", "time tracking", "laps", "useTimer"],
  imports: ["Timer"],
  usage: '<Timer mode="down" duration={25 * 60} aria-label="Focus time" />',
  examples: ["timer-stopwatch", "timer-focus", "timer-tracking"],
  exampleTitles: {
    "timer-focus": "25 minutes in a ring",
    "timer-tracking": "Going on after a reload",
  },
  notes: [
    {
      id: "exact",
      title: "It can't fall behind",
      text: "Browsers slow timers down in hidden tabs, and stop them while the computer sleeps. Timer keeps the moment it was started and reads the clock, so the time is right as soon as somebody looks. `onEnd` comes as soon as the browser lets it, and `overBy` says how late that is.",
    },
    {
      id: "keep",
      title: "Going on after a reload",
      text: "Keep what `onStateChange` gives, and pass `startedAt` and `elapsed` back. Nothing has to be saved each second. For hours that somebody pays for, let your server say when it started: then all tabs and devices show the same.",
      code: "<Timer\n  startedAt={saved.startedAt}\n  elapsed={saved.elapsed}\n  onStateChange={(state) => save(state)}\n/>",
    },
    {
      id: "sound",
      title: "Sounds",
      text: "Timer is silent. Play your own sound in `onEnd`. Browsers allow it once somebody has pressed a button on the page.",
    },
    {
      id: "own",
      title: "One of your own",
      text: "`useTimer` takes the same options and gives the numbers and the functions without any parts.",
      code: 'const { remaining, running, start, pause } = useTimer({ mode: "down", duration: 60 });',
    },
  ],
  props: [
    {
      component: "Timer",
      rows: own,
    },
    { component: "useTimer", rows: timer },
    {
      component: "TimerStart, TimerReset, TimerLap",
      rows: {
        children: {
          type: "ReactNode",
          description:
            "In place of the word or the icon. The word of TimerStart changes with what a press does; yours stays.",
        },
      },
      inherits: button,
    },
  ],
  variants: {
    axes: {
      variant: ["text", "ring", "compact"],
      mode: ["up", "down"],
      size: ["sm", "md", "lg"],
      state: ["idle", "running", "paused", "finished"],
    },
    except: [
      {
        when: { mode: ["up"], state: ["finished"] },
        why: "Without a duration, a time that runs up has no end.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves between the buttons." },
    { keys: "Enter or Space", action: "Presses the button. No key works for the whole page." },
  ],
  accessibility:
    "The time has the role timer: screen readers read it in words when they come to it, and aren't told each second. That it started, paused or ended is said politely with the time, and when a minute is left. The button to start changes its name to what a press does: Start, Pause, Continue. Reset and Lap keep the focus when they switch off. The fastest and the slowest lap are marked in words. Say what it measures with an aria-label.",
  motion:
    "The ring moves evenly from second to second; with reduced motion it goes in steps, and tenths show only while the time stands still. Tenths are written into the text in animation frames, without rendering React.",
  exceptions: [
    {
      check: "reduced-motion",
      example: "variants",
      why: "The rings of the running timers go on once a second, as the time in them does: in steps, without sliding.",
    },
  ],
  size: {
    limit: 6000,
    why: "A clock that stays right through sleep, reloads and a clock set back, and six parts with the ring and the table of laps.",
  },
  variables: [
    {
      name: "--glowyx-timer-time-text",
      default: "3rem",
      description: "How large the time is written. It gets smaller where it would not fit.",
      part: "timer-clock",
    },
    {
      name: "--glowyx-timer-ring-width",
      default: "11rem",
      description: "How wide a ring is, from edge to edge.",
      part: "timer-display",
    },
    {
      name: "--glowyx-timer-fill",
      type: "color",
      default: "var(--primary)",
      description: "What is left of a ring.",
      part: "timer-ring-rest",
    },
  ],
} as const satisfies Item;
