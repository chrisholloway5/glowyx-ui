import type { LogoOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const drawing = "string | ReactElement";

const rows: PropDocs<LogoOwnProps> = {
  label: {
    type: "string",
    description:
      "Required. The product's name: what a screen reader says, and what shows when a file can't be loaded.",
  },
  full: {
    type: drawing,
    description: "The sign with the word: a file's address, or an svg written in the page.",
  },
  sign: {
    type: drawing,
    description: "The sign alone. With only one of the two, that one is shown everywhere.",
  },
  fullDark: { type: drawing, default: "full", description: "full for a dark ground." },
  signDark: { type: drawing, default: "sign", description: "sign for a dark ground." },
  show: { type: '"full" | "sign"', default: '"full"', description: "Which of them to show." },
  ground: {
    type: '"auto" | "light" | "dark"',
    default: '"auto"',
    description:
      "What it stands on. auto follows the mode of the page, or of the part around it that has a mode of its own.",
  },
  ink: {
    type: '"original" | "current"',
    default: '"original"',
    description:
      "current paints an svg in the page in the colour of the text around it. It does nothing to a file.",
  },
  size: {
    type: '"sm" | "md" | "lg" | number',
    default: '"md"',
    description:
      "The height: 20, 28 or 40px, or a number of px, all of which grow with the text. The width follows from the drawing.",
  },
  decorative: {
    type: "boolean",
    default: "false",
    description: "Hides it from screen readers, for one beside the same name in words.",
  },
};

export default {
  kind: "component",
  id: "logo",
  title: "Logo",
  description: "Shows your own logo: light or dark, whole or only its sign.",
  category: "media",
  keywords: ["brand", "logotype", "wordmark", "dark mode logo", "logo mark", "navbar logo"],
  imports: ["Logo"],
  usage:
    'export function Brand() {\n  return (\n    <a href="/">\n      <Logo label="Tolverby" full="/logo.svg" fullDark="/logo-dark.svg" />\n    </a>\n  );\n}',
  examples: [
    "logo-basic",
    "logo-in-a-navbar",
    "logo-folding",
    "logo-on-a-dark-panel",
    "logo-one-colour",
  ],
  exampleTitles: {
    "logo-in-a-navbar": "A link to the first page",
    "logo-folding": "In a sidebar that folds",
    "logo-one-colour": "In the colour of the text",
  },
  notes: [
    {
      id: "files",
      title: "A file or an svg in the page",
      text: "With files, the page loads both versions, also the one that doesn't show. An svg written in the page loads nothing, is there at once and can take the text's colour. A file needs `width` and `height`, or a `viewBox`, in its own svg. The width is only known once it has arrived, so what stands beside it moves then: to keep that from happening, set the width by `className`, such as `w-32`.",
    },
    {
      id: "ids",
      title: "Gradients",
      text: "An id counts for the whole page. When two drawings share the id of a gradient and the first of them is hidden, the second loses its colours. Take each id from `useId`.",
      code: 'function Sign() {\n  const glow = useId();\n  return (\n    <svg viewBox="0 0 28 28" aria-hidden="true">\n      <linearGradient id={glow}>\n        <stop stopColor="#24508f" />\n        <stop offset="1" stopColor="#1c7a6d" />\n      </linearGradient>\n      <circle cx="14" cy="14" r="12" fill={"url(#" + glow + ")"} />\n    </svg>\n  );\n}',
    },
    {
      id: "one-colour",
      title: "One colour",
      text: '`ink="current"` gives one colour to all that has a fill or a line. A white letter on a coloured square then vanishes into it: in a drawing for one colour, the letter is a hole in the square. Colours in a `style` attribute stay as they are.',
    },
    {
      id: "room",
      title: "The room around it",
      text: "A logo keeps a clear edge of a quarter of its height. `m-0` takes it away, for a row that has its own spacing.",
    },
    {
      id: "which",
      title: "The whole logo or its sign",
      text: "The logo doesn't measure the room it has, since it would then jump after the page has loaded. Let what knows about the room choose `show`, such as the state of the sidebar.",
    },
  ],
  props: [
    {
      component: "Logo",
      rows,
      inherits: {
        text: "Also takes className, a ref and any attribute of a span, but no children. All of them on",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/span",
      },
    },
  ],
  variants: {
    axes: {
      show: ["full", "sign"],
      ground: ["light", "dark"],
      ink: ["original", "current"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { ground: ["dark"], ink: ["current"] },
        why: "In the colour of the text it looks the same on any ground.",
      },
    ],
  },
  accessibility:
    "One image with the product's name, whichever drawing shows. In a link, that name is the link's. The version that doesn't show isn't read. In forced colours a coloured logo keeps its colours on a plate of the ground it was made for, and one in the text's colour follows the reader's. When a file can't be loaded, the name stands there in words, or its first letter in place of the sign.",
} as const satisfies Item;
