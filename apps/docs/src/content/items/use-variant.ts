import type { UseVariantOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseVariantOptions> = {
  weights: {
    type: "readonly number[]",
    default: "1 each",
    description:
      "How often each version is chosen, in the order of `variants`: `[9, 1]` gives the second to one in ten. One with a weight of 0 is never chosen, but whoever has it already keeps it.",
  },
  forced: {
    type: "string",
    description:
      "A version to show without choosing or storing one, such as what your server has chosen.",
  },
  onVariantChange: {
    type: "(variant: string) => void",
    description:
      "Called when the version is known, and again when it is another, once in each component that calls the hook. For your statistics.",
  },
};

export default {
  kind: "hook",
  id: "use-variant",
  title: "useVariant",
  description: "Gives each visitor one of several versions, and the same one at the next visit.",
  category: "hooks",
  keywords: [
    "A/B testing",
    "split testing",
    "experiment",
    "feature flag",
    "variant",
    "bucketing",
    "random assignment",
  ],
  imports: ["Button", "useVariant"],
  usage: `export function JoinButton({ count }: { count: (version: string) => void }) {
  const words = useVariant("join-button", ["Join free", "Start now"], { onVariantChange: count });

  return <Button className={words ? undefined : "invisible"}>{words ?? "Join free"}</Button>;
}`,
  clientUsage: true,
  examples: ["use-variant-basic", "use-variant-forced"],
  exampleTitles: {
    "use-variant-basic": "Two words for the same button",
    "use-variant-forced": "A version that the server has chosen",
  },
  notes: [
    {
      id: "wait",
      title: "Until it is known",
      text: "On a server and in the first moment it is undefined. Keep the place free, as with `invisible` in the usage: a word that turns into another under somebody's eyes spoils the page and your numbers.",
    },
    {
      id: "server",
      title: "Let your server choose for what is seen first",
      text: "For the top of a landing page, choose on the server, keep the choice in a cookie of yours and hand it over as `forced`. The right version is then in the page from the start, and nothing is stored in the browser.",
    },
    {
      id: "browser",
      title: "A browser, not a person",
      text: "The choice is in localStorage: the same person has another one on their phone, and a new one after clearing the browser. To have the same version everywhere, choose by the account on your server.",
    },
    {
      id: "count",
      title: "Count what is seen and what is done",
      text: "`onVariantChange` tells which version was drawn, also far down the page: `useInView` knows when somebody has it on screen. Send it with an id, and with it what people did afterwards: the hook does no statistics. In many countries you need consent before you store a choice like this one.",
    },
  ],
  signature:
    "useVariant<V extends string>(name: string, variants: readonly V[], options?: UseVariantOptions): V | undefined",
  parameters: {
    name: {
      type: "string",
      description:
        "The name of the test. All pieces that ask for the same name have the same version, in other tabs too.",
    },
    variants: {
      type: "readonly V[]",
      description:
        "The versions to choose from. When the one a visitor had is no longer there, they get another.",
    },
    "options.weights": options.weights,
    "options.forced": options.forced,
    "options.onVariantChange": options.onVariantChange,
  },
  returns: {
    type: "V | undefined",
    description:
      "One of `variants`, or undefined on a server and until the browser's answer is there.",
  },
  accessibility:
    "Each version has to be usable by everybody: test all of them, not only the one you see.",
} as const satisfies Item;
