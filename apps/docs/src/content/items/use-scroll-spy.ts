import type { UseScrollSpyOptions, UseScrollSpyReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseScrollSpyOptions> = {
  ids: {
    type: "readonly string[]",
    description:
      "The ids of the sections, or of their headings, in the order they stand on the page. One that isn't there yet is found when it comes.",
  },
  offset: {
    type: 'number | "scroll-padding"',
    default: '"scroll-padding"',
    description:
      "How far below the upper edge a section counts as reached, in px. By default it is where a link to the section stops: the scroller's `scroll-padding-top` and the section's own `scroll-margin-top`.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: "The element that scrolls, when it isn't the page.",
  },
  hash: {
    type: '"push" | "replace" | false',
    default: '"push"',
    description:
      "What `goTo` does with the address: a new step in the history, as a link does, the same step, or nothing. Take `false` with a router that keeps its own address in the hash.",
  },
};

const returned: PropDocs<UseScrollSpyReturn> = {
  active: {
    type: "string | null",
    description:
      "The id of the section the reader is in. null above the first one, and on a server.",
  },
  visible: {
    type: "string[]",
    description:
      "Every section that is in view, in the order of ids. A heading counts with the text below it.",
  },
  goTo: {
    type: "(id: string) => void",
    description:
      "Scrolls to a section, puts it in the address and moves the focus there. It is the same function in every render.",
  },
};

export default {
  kind: "hook",
  id: "use-scroll-spy",
  title: "useScrollSpy",
  description: "Tells which section of a page the reader is in.",
  category: "hooks",
  keywords: ["table of contents", "active section", "jump links", "anchor", "on this page"],
  imports: ["useScrollSpy"],
  usage:
    'const ids = ["prices", "opening-hours", "contact"];\n\nexport function OnThisPage() {\n  const { active } = useScrollSpy({ ids });\n\n  return (\n    <nav aria-label="On this page">\n      {ids.map((id) => (\n        <a key={id} href={"#" + id} aria-current={active === id ? "location" : undefined}>\n          {id}\n        </a>\n      ))}\n    </nav>\n  );\n}',
  clientUsage: true,
  examples: ["use-scroll-spy-basic", "use-scroll-spy-area"],
  exampleTitles: {
    "use-scroll-spy-basic": "Links that follow the reader",
    "use-scroll-spy-area": "Sections in a box that scrolls",
  },
  notes: [
    {
      id: "last-sections",
      title: "Short sections at the end",
      text: "The last sections of a page are often too short to reach its top. Over the last screen the line that a section has to pass therefore moves from the top of the window to its bottom, so each of them is active for a while.",
    },
    {
      id: "chosen",
      title: "After a jump",
      text: "The section that somebody chose, with `goTo` or with an ordinary link to it, is active at once and stays so until they scroll away from it. The mark doesn't run through the sections on the way.",
    },
    {
      id: "links",
      title: "Links or goTo",
      text: "Take plain links where you can: they work before the script has loaded, and can be copied. `goTo` is for buttons and for a box that scrolls, where a link would move the page as well. A link glides if you ask for it in your CSS:",
      code: "@media (prefers-reduced-motion: no-preference) {\n  html {\n    scroll-behavior: smooth;\n  }\n}",
      lang: "css",
    },
    {
      id: "sticky-header",
      title: "Below a sticky header",
      text: "Give the page the header's height as `scroll-padding-top`. Links and `goTo` stop below the header, and the hook counts from there.",
      code: "html {\n  scroll-padding-top: 5rem;\n}",
      lang: "css",
    },
  ],
  signature: "useScrollSpy(options: UseScrollSpyOptions): UseScrollSpyReturn",
  parameters: {
    "options.ids": options.ids,
    "options.offset": options.offset,
    "options.target": options.target,
    "options.hash": options.hash,
  },
  returns: {
    type: "UseScrollSpyReturn",
    description: "The section the reader is in, those in view, and a way to go to one.",
    rows: returned,
  },
  accessibility:
    'Mark the link of the active section with `aria-current="location"`, and not by colour alone. `goTo` moves the focus to the section, so Tab goes on from there. Nothing is announced while the page scrolls.',
  motion: "`goTo` glides, and jumps when the reader asks the system for reduced motion.",
  size: {
    limit: 2600,
    why: "It measures sections against every kind of offset, holds a chosen one through a jump, and does all that a link does: address, focus and place.",
  },
} as const satisfies Item;
