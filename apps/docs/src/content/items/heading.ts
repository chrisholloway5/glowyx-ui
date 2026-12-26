import type { HeadingOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const headingProps: PropDocs<HeadingOwnProps> = {
  level: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "Its place in the page's outline, which picks the element, h1 to h6.",
  },
  size: {
    type: '"display-lg" | "display-md" | "display-sm" | "title-xl" | "title-lg" | "title-md" | "title-sm"',
    description:
      "How large it looks. By default title-xl for level 1, title-lg for 2, title-md for 3 and title-sm for the others.",
  },
  weight: {
    type: '"medium" | "semibold" | "bold"',
    description:
      "By default the theme's weight for headings, --glowyx-heading-weight, or else the one that belongs to the size.",
  },
  tone: {
    type: '"default" | "muted" | "primary" | "inherit"',
    default: '"default"',
    description: "The colour. inherit takes the one around it, for a heading on a filled surface.",
  },
  align: {
    type: '"start" | "center" | "end"',
    description: "By default as the text around it.",
  },
  wrap: {
    type: '"balance" | "pretty" | "wrap"',
    default: '"balance"',
    description:
      "Where lines break: balance makes them equally long, pretty leaves no word alone on the last, wrap fills each.",
  },
  trim: {
    type: "boolean",
    default: "false",
    description:
      "Takes the empty space above the capitals and below the base line away, in browsers that know text-box. It does nothing together with lines.",
  },
  lines: {
    type: "number",
    description: "Cuts it after so many lines, for the eye only. By default all of them are shown.",
  },
};

export default {
  kind: "component",
  id: "heading",
  title: "Heading",
  description: "A heading whose level for the page's outline and whose size are chosen apart.",
  category: "typography",
  keywords: ["title", "headline", "h1", "h2", "display", "typography", "outline"],
  imports: ["Heading"],
  usage:
    'export function Billing() {\n  return (\n    <Heading level={2} size="title-lg">\n      Billing\n    </Heading>\n  );\n}',
  examples: [
    "heading-levels",
    "heading-display",
    "heading-with-gradient-text",
    "heading-as-a-link",
    "heading-long-words",
  ],
  exampleTitles: {
    "heading-levels": "Level and size",
    "heading-with-gradient-text": "A glowing word",
    "heading-as-a-link": "As a link",
  },
  notes: [
    {
      id: "level-and-size",
      title: "Level first, then size",
      text: "Many people move through a page by its headings, and `level` is what they go by: a heading under an `h2` is an `h3`, however small or large it should look. So choose `level` by what it stands under, never by eye, and then set `size` if the usual one doesn't suit the place.",
    },
    {
      id: "spacing",
      title: "Space around it",
      text: "A heading has no margins. Leave the space to what holds it, with `gap` or a class such as `mt-6`.",
    },
    {
      id: "growing",
      title: "Sizes that grow",
      text: "Titles and displays grow with the nearest container, or with the window when there is none. In a narrow column of a wide page put `@container` on the column, or a display takes its size from the window.",
    },
    {
      id: "in-a-dialog",
      title: "In a dialog or a card",
      text: "Parts such as DialogTitle name what they stand in, so keep them and give them the look of a heading through `render`.",
      code: '<DialogTitle render={<Heading level={2} size="title-md" />}>Delete the project?</DialogTitle>',
    },
    {
      id: "language",
      title: "Long words",
      text: "A word that is wider than its box is broken. For a hyphen at the right place the page has to say its language, with `lang` on `html` or on the part. Words of fewer than 14 letters are never cut in two.",
    },
  ],
  props: [
    {
      component: "Heading",
      rows: headingProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a heading. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      size: [
        "display-lg",
        "display-md",
        "display-sm",
        "title-xl",
        "title-lg",
        "title-md",
        "title-sm",
      ],
      weight: ["medium", "semibold", "bold"],
      tone: ["default", "muted", "primary"],
    },
  },
  accessibility:
    "A real h1 to h6. With render on another plain element, such as a div, it gets role=\"heading\" and aria-level. A component in render has to draw a heading itself. What lines cuts stays in the heading's name. Without words it isn't drawn, since a screen reader would stop at a heading that says nothing; in development the console says so, unless it is an empty text, which may still be on its way.",
} as const satisfies Item;
