import type {
  CitationGroupOwnProps,
  CitationLabels,
  CitationOwnProps,
  CitationProps,
  CitationSource,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const supportType = '"full" | "partial" | "none"';

const rows: PropDocs<CitationOwnProps & Pick<CitationProps, "className">> = {
  source: {
    type: "CitationSource | null",
    description:
      "What it stands for. Without one it is grey and no link, until the source arrives.",
  },
  sources: {
    type: "readonly CitationSource[]",
    description: "Several in one mark. Its card goes from one to the next.",
  },
  index: {
    type: "number",
    default: "1",
    description: "The number of its source, or of the first of several.",
  },
  label: {
    type: "string",
    description: "What it shows, in place of the number or the name of the site.",
  },
  variant: {
    type: '"number" | "chip"',
    default: '"number"',
    description: "A small number, or a pill with the name of the site.",
  },
  support: {
    type: supportType,
    default: '"full"',
    description:
      "How well the source backs the sentence. partial has a dashed line and says so on the card. none is a warning that nothing was found, whatever source says.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "For text of 14 or of 16px." },
  copyable: {
    type: "boolean",
    default: "false",
    description: "Leaves the number in a text that people copy, in square brackets.",
  },
  onOpenSource: {
    type: "(source: CitationSource, event) => void",
    description:
      "Shows the source in your app, such as beside the chat. A press calls it and follows no link. With Ctrl or Command the link still opens.",
  },
  render: {
    ...renderRow,
    description: "Your router's link, for a source on your own site.",
  },
  labels: {
    type: "Partial<CitationLabels>",
    description: "The words it writes itself, for a page in another language.",
  },
  className: classNameRow,
};

const source: PropDocs<CitationSource> = {
  title: {
    type: "string | null",
    description: "Its title, as the page gives it. By default its address.",
  },
  href: {
    type: "string | null",
    description:
      "Its address. One that isn't safe to follow, such as javascript:…, is no link. One on another site opens a new tab.",
  },
  host: {
    type: "string",
    description: 'Where it comes from, in place of the name of the site: "Handbook, page 12".',
  },
  quote: { type: "string", description: "The passage that was used." },
  icon: {
    type: "ReactNode",
    description: "A picture or an icon. None is fetched by itself.",
  },
  date: {
    type: "string",
    description:
      'When it was written. A day such as "2026-12-24" is put in the reader\'s own form.',
  },
  index: {
    type: "number",
    description: "Its number, among several. By default one more than that of the one before it.",
  },
};

const group: PropDocs<CitationGroupOwnProps> = {
  children: {
    type: "ReactNode",
    description: "The Citations. Anything else among them isn't shown.",
  },
  support: {
    type: supportType,
    description:
      "How well they back the sentence together. By default as well as the best of them.",
  },
};

const labels: PropDocs<CitationLabels> = {
  source: {
    type: "(mark: string, title: string) => string",
    default: "Source 1: Opening hours",
    description: "The name of a mark. mark is what one sees of it.",
  },
  sources: {
    type: "(mark: string) => string",
    default: "Sources 1–3",
    description: "The name of a mark for several.",
  },
  pending: {
    type: "(mark: string) => string",
    default: "Source 1, still to come",
    description: "The name of one that hasn't arrived.",
  },
  partial: {
    type: "string",
    default: '"Backs only a part of this"',
    description: "In the name and on the card, with support partial.",
  },
  none: {
    type: "string",
    default: '"No source"',
    description: "On a chip, with support none.",
  },
  noneFound: {
    type: "string",
    default: '"No source was found for this"',
    description: "The name and the words on the card, with support none.",
  },
  untitled: {
    type: "string",
    default: '"Untitled"',
    description: "For a source with neither a title nor an address.",
  },
  newTab: {
    type: "string",
    default: '"opens in a new tab"',
    description: "For screen readers, on a link that opens a new tab.",
  },
  previous: {
    type: "string",
    default: '"Previous source"',
    description: "The name of the button to the one before.",
  },
  next: {
    type: "string",
    default: '"Next source"',
    description: "The name of the button to the next one.",
  },
  position: {
    type: "(place: number, count: number) => string",
    default: "2 of 3",
    description: "Which of several is shown.",
  },
};

export default {
  kind: "component",
  id: "citation",
  title: "Citation",
  description: "A small number in a sentence that shows which source backs it.",
  category: "ai",
  keywords: ["footnote", "reference", "source", "grounding", "rag", "inline citation", "evidence"],
  imports: ["Citation"],
  usage:
    '<p>\n  Bees fly from about 10 °C.\n  <Citation\n    index={1}\n    source={{\n      title: "The year of a beekeeper",\n      href: "https://bees.example/year",\n      quote: "They leave the hive once it is warmer than 10 °C.",\n    }}\n  />\n</p>',
  examples: [
    "citation-basic",
    "citation-several",
    "citation-chips",
    "citation-in-markdown",
    "citation-open-beside",
  ],
  exampleTitles: {
    "citation-several": "Several sources in one mark",
    "citation-chips": "Names in place of numbers",
    "citation-in-markdown": "From your Markdown engine, with sources that come later",
    "citation-open-beside": "A document that opens beside the text",
  },
  notes: [
    {
      id: "space",
      title: "No space before it",
      text: "Write it right behind the word or the full stop. Then no line ends between the two, and a number never begins a line. It keeps a little distance by itself.",
      code: "It opens at nine.<Citation source={hours} /> On Sundays it is closed.",
    },
    {
      id: "fingers",
      title: "Under a finger",
      text: "A finger can't hover. So its first press shows the card, and the title on the card, or a second press on the mark, opens the source.",
    },
    {
      id: "markdown",
      title: "With a Markdown engine",
      text: "Let the model write a mark that your engine knows, such as a footnote, and map it to a Citation. Sources often come after the text: leave `source` empty until then. The number is there from the start, so nothing moves.",
    },
    {
      id: "claims",
      title: "It checks nothing itself",
      text: "Whether a source backs a sentence is for your server to find out. Say it with `support`: a sentence that seems backed and isn't is worse than one without a number.",
    },
    {
      id: "sources",
      title: "With a list of all sources",
      text: "Put a Sources below the answer, with the same numbers. It shows what was read, also what no sentence stands on.",
    },
  ],
  props: [
    {
      component: "Citation",
      rows,
      inherits: {
        text: "Also takes the props of an a element. See",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a",
      },
    },
    { component: "CitationSource", rows: source },
    {
      component: "CitationGroup",
      rows: group,
      inherits: {
        text: "Also takes the props of a Citation but index, source and sources. See",
        label: "Citation",
        href: "/docs/components/citation/",
      },
    },
    { component: "CitationLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["number", "chip"],
      support: ["full", "partial", "none"],
      size: ["sm", "md"],
    },
  },
  size: {
    limit: 3_800,
    why: "One mark is a link, a button or still to come, with a card that goes through several sources.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes from mark to mark, and shows the card of each." },
    {
      keys: "Enter",
      action: "Opens the source. On a mark for several it opens the card and moves into it.",
    },
    {
      keys: "Escape",
      action: "Closes the card. The focus stays on the mark, or comes back to it.",
    },
  ],
  accessibility:
    'A link named "Source 1: Opening hours", so that a list of the links on a page makes sense. Several in one mark, and a source without an address, are a button that opens a card with that name, and each step in it is read out. The card opens with the focus too, the pointer may move onto it, and Escape closes it. How well a source backs a sentence is in the name and in words on the card. One that hasn\'t arrived is plain text. The mark is small, and the place that can be pressed is at least 24px high and wide.',
  motion: "The card fades in as Preview Card's does, and is there at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-citation-width",
      default: "11rem",
      description: "How wide a `chip` gets at most.",
    },
  ],
} as const satisfies Item;
