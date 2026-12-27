import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-change-effect",
  title: "useChangeEffect",
  description: "Runs an effect when a value changes, and not when the component appears.",
  category: "hooks",
  keywords: [
    "effect on change",
    "skip first render",
    "did not mount",
    "run on update",
    "previous values in an effect",
    "save on change",
    "log a change",
    "componentDidUpdate",
  ],
  imports: ["useChangeEffect"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Price({ value }: { value: number }) {
  const [move, setMove] = useState(0);

  useChangeEffect(
    ([before]) => {
      setMove(value - before);
      const timer = setTimeout(() => setMove(0), 1000);
      return () => clearTimeout(timer);
    },
    [value],
  );

  return <p className={move > 0 ? "text-success" : undefined}>{value}</p>;
}`,
  clientUsage: true,
  examples: ["use-change-effect-basic", "use-change-effect-save"],
  exampleTitles: {
    "use-change-effect-basic": "A price that shows where it went",
    "use-change-effect-save": "Settings that save themselves",
  },
  notes: [
    {
      id: "event",
      title: "Not for what a press does",
      text: "What follows from a press belongs into its handler, which knows the old value and the new one. This is for a change that comes from outside or from several places: a prop, the address, another window, an answer of the server.",
    },
    {
      id: "clean-up",
      title: "The clean-up",
      text: "It runs before the next change and when the component goes, as that of `useEffect`, but not when the component only renders again. So a timer in it waits its whole time. When React hides a part of the page (Activity) and shows it again, what was cleaned up is done once more; an effect without a clean-up isn't.",
    },
    {
      id: "linter",
      title: "The rule for dependencies",
      text: "Name `useChangeEffect` in `additionalHooks` of the rule `react-hooks/exhaustive-deps`, and ESLint checks its list too.",
    },
  ],
  signature:
    "useChangeEffect<const Values extends readonly unknown[]>(effect: (previous: Values) => void | (() => void), dependencies: Values): void",
  parameters: {
    effect: {
      type: "(previous: Values) => void | (() => void)",
      description:
        "What is done at a change. It gets the values from before, in the order of the list, and may return a clean-up, which runs before the next change and when the component goes. It is always the newest function.",
      required: true,
    },
    dependencies: {
      type: "Values",
      description:
        "The values to watch, compared with `Object.is`. An object that is written anew in each render is a change each time.",
      required: true,
    },
  },
  returns: {
    type: "void",
    description:
      "Nothing. The effect doesn't run at the first render, in Strict Mode neither, and never on a server.",
  },
  accessibility:
    "It has no look of its own. What it tells people belongs into a status region that is in the page before its text comes.",
} as const satisfies Item;
