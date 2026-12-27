import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-motion-budget",
  title: "useMotionBudget",
  description: "Says how much may move on the page now: everything, less, or nothing.",
  category: "hooks",
  keywords: [
    "battery",
    "save data",
    "slow device",
    "frame rate",
    "jank",
    "reduced motion",
    "performance",
  ],
  imports: ["Aurora", "useMotionBudget"],
  usage: `export function Hero() {
  const budget = useMotionBudget();

  return (
    <header className="relative">
      {budget === "full" && <Aurora className="absolute inset-0" />}
      <h1 className="relative">Harbour tours</h1>
    </header>
  );
}`,
  clientUsage: true,
  examples: ["use-motion-budget-basic", "use-motion-budget-setting"],
  exampleTitles: {
    "use-motion-budget-basic": "Rain that takes what the page can spare",
    "use-motion-budget-setting": "A setting that knows better than the device",
  },
  notes: [
    {
      id: "less",
      title: "What to do with less",
      text: "Leave out what costs most and is missed least: blur, shadows that move, particles, films in the background. What tells people something, such as a spinner, stays.",
    },
    {
      id: "jerk",
      title: "When the page can't keep up",
      text: 'Two seconds after the page is there the hook looks at its frames for a second, and then every ten seconds. If a quarter of them took longer than 40 ms, twice in a row, the answer is `"less"`. A pause of half a second or more counts for nothing: a computer that slept, or a browser that rests the page. It stays so while a component uses the hook: the effects would else go on and off.',
    },
    {
      id: "browsers",
      title: "What browsers tell",
      text: "Only some browsers tell of the battery and of saving data, such as Chrome on Android. The frames and reduced motion work in all of them.",
    },
    {
      id: "server",
      title: "On a server",
      text: 'A server knows nothing of the device, so its page says `"full"` until React has taken over. What is dear to load, such as a film, is better left out until then, with `useHydrated`.',
    },
    {
      id: "one",
      title: "Use it often",
      text: "All components share one look at the frames and one set of listeners. `measure: false` leaves the frames out for a component.",
      code: "const budget = useMotionBudget({ measure: false });",
    },
  ],
  signature: "useMotionBudget(options?: UseMotionBudgetOptions): MotionBudget",
  parameters: {
    "options.measure": {
      type: "boolean",
      default: "true",
      description: "`false` leaves out how smoothly the page runs.",
    },
  },
  returns: {
    type: '"full" | "less" | "still"',
    description:
      '`"still"` for people who asked the system for less motion, and where they have paused the page with a `PauseMotionButton`. `"less"` while the battery is under a fifth and not charging, while data is saved, and once the page has jerked. Else `"full"`, as on a server.',
  },
  accessibility:
    'Take `"still"` at its word: nothing moves by itself then. What moves for longer than five seconds needs a way to stop it with every budget (WCAG 2.2.2).',
} as const satisfies Item;
