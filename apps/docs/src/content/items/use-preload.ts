import type { UsePreloadReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UsePreloadReturn> = {
  status: {
    type: '"idle" | "loading" | "done"',
    description:
      "`idle` while `enabled` is false, `done` when every file has settled, be it there or not, and `loading` between the two.",
  },
  loaded: { type: "number", description: "How many of the files are there." },
  total: {
    type: "number",
    description: "How many files there are, the same address counted once.",
  },
  failed: {
    type: "readonly string[]",
    description: "The addresses that did not come, in the order of the list.",
  },
};

export default {
  kind: "hook",
  id: "use-preload",
  title: "usePreload",
  description:
    "Loads pictures, sounds and fonts ahead, says how far it is, and when all are there.",
  category: "hooks",
  keywords: [
    "preload images",
    "prefetch assets",
    "loading screen",
    "font preload",
    "audio preload",
    "asset loader",
    "progress bar",
    "wait for images",
  ],
  imports: ["Progress", "usePreload"],
  usage:
    'const files = [\n  { src: "/harbour.jpg", as: "image" },\n  { src: "/gulls.ogg", as: "audio" },\n] as const;\n\nexport function Gallery() {\n  const { status, loaded, total } = usePreload(files);\n\n  if (status === "loading")\n    return <Progress value={loaded} max={total} aria-label="Loading the gallery" />;\n  return <img src="/harbour.jpg" alt="The harbour at dawn" />;\n}',
  clientUsage: true,
  examples: ["use-preload-basic", "use-preload-game"],
  exampleTitles: {
    "use-preload-basic": "A gallery that opens when its pictures are there",
    "use-preload-game": "A game that waits for its sounds",
  },
  notes: [
    {
      id: "how-each-is-loaded",
      title: "How each kind is loaded",
      text: 'A picture is fetched with `new Image()` and is there at its load event. A sound with `new Audio()` and `preload: "auto"`, and is there at `canplaythrough`, when it can play to the end without stopping. A font with `new FontFace(family, url(...))`, and is added to `document.fonts` once it has loaded, so that CSS can name it. A font without a `family` is never asked for and counts as failed.',
    },
    {
      id: "one-that-fails",
      title: "One that does not come",
      text: "A file that fails counts as settled, and its address goes into `failed`. The rest go on, and `onDone` is called all the same. So a missing picture never holds up the page: show what you can, and name what is missing.",
    },
    {
      id: "changing-the-list",
      title: "Changing the list",
      text: "The list is compared by its contents, so a new array of the same files at each render starts nothing again. A changed list keeps what is already there and loads only what is new. A file that is there is never fetched twice, even when it leaves the list and comes back.",
    },
    {
      id: "turning-it-off",
      title: "Turning it off",
      text: "With `enabled: false` the status is `idle` and no further file is started. A file already on its way is left to finish, and its answer is kept. Turn it on again and the rest go on from where they were.",
    },
    {
      id: "fonts",
      title: "Fonts and the first paint",
      text: "Text that already names the family changes to it as soon as the font is there, and may jump. Show it when `status` is `done`, or give the fallback the same widths with `size-adjust`.",
    },
    {
      id: "sounds-on-a-phone",
      title: "Sounds on a phone",
      text: "Safari on a phone may load no sound before somebody has pressed something, and then the list isn't done until it does. So always offer a way to go on, as the second example does.",
    },
  ],
  signature:
    "usePreload(files: readonly PreloadFile[], options?: UsePreloadOptions): UsePreloadReturn",
  parameters: {
    files: {
      type: "readonly PreloadFile[]",
      description:
        'What to load, each `{ src, as: "image" | "audio" | "font", family? }`. The same file twice is loaded once. An empty list is done at once.',
      required: true,
    },
    "options.enabled": {
      type: "boolean",
      default: "true",
      description: "Set false to start nothing. The status is then `idle`.",
    },
    "options.atOnce": {
      type: "number",
      default: "4",
      description:
        "How many files load at the same time, in the order of the list. Never fewer than one.",
    },
    "options.onDone": {
      type: "(failed: readonly string[]) => void",
      description:
        "Called once for a list, with the addresses that did not come, when its last file has settled. Not called for an empty list.",
    },
  },
  returns: {
    type: "UsePreloadReturn",
    description: "How far it has gone, and what is missing.",
    rows,
  },
  accessibility:
    "Show the progress with Progress, which has a name and a value, and never hold the page back for longer than a few seconds: offer a way to go on without what is still loading.",
} as const satisfies Item;
