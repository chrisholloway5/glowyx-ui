import type { FontPairingPickerOwnProps, FontPairingPreviewOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const previewRows: PropDocs<FontPairingPreviewOwnProps> = {
  pairing: {
    type: "FontPairing",
    description:
      "An entry of fontPairings, or one of your own: { id, title, heading, body, mono }.",
  },
  fonts: {
    type: "(WebFont & { id: string })[]",
    description: "The fonts that a pairing names by their ids: fontList, or fonts of your own.",
  },
  source: {
    type: "(font: WebFontRequest) => string | null | Promise<string | null>",
    description:
      "Says where the fonts' files are, as in useWebFont. Without it, only fonts that the page has are drawn.",
  },
  sample: {
    type: '"article" | "interface" | "product" | { title, text, code?, action? }',
    default: '"article"',
    description: "What the small page shows, or words of your own.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of the small page." },
  lang: {
    type: "string",
    default: "the page's",
    description: "The language of your own words. It decides their direction and their font.",
  },
};

const pickerRows: PropDocs<FontPairingPickerOwnProps> = {
  pairings: {
    type: "FontPairing[]",
    description: "What there is to choose from: entries of fontPairings, or your own.",
  },
  fonts: previewRows.fonts,
  source: previewRows.source,
  sample: previewRows.sample,
  size: { ...previewRows.size, description: "The size of the cards." },
  columns: {
    type: "1 | 2 | 3 | 4",
    default: "2",
    description: "The most columns there are. Fewer when there is no room for them.",
  },
  lang: {
    type: "string",
    description:
      "The language of the page that is to be set. A pairing that can't write it says so on its card.",
  },
  labels: {
    type: "Partial<FontPairingPickerLabels>",
    description: "The words below the titles and on the button, to translate them.",
  },
};

export default {
  kind: "component",
  id: "font-pairing-picker",
  title: "Font Pairing Picker",
  description: "Shows headings and text in matched fonts to choose from, as small page samples.",
  category: "typography",
  keywords: [
    "font pairs",
    "font combination",
    "typography picker",
    "heading and body font",
    "brand",
  ],
  imports: ["FontPairingPicker", "fontList", "fontPairings"],
  usage:
    // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code to show
    'const ids = ["font-pairing-bookish", "font-pairing-contrast", "font-pairing-literary"];\n\n<FontPairingPicker\n  aria-label="Fonts of your site"\n  name="fonts"\n  pairings={fontPairings.filter(({ id }) => ids.includes(id))}\n  fonts={fontList}\n  source={({ id, weight }) => `/fonts/${id}-${weight}.woff2`}\n/>',
  clientUsage: true,
  size: {
    limit: 4000,
    why: "It holds the small page in three kinds, the names of 26 scripts, and applyFontPairing, which sets the fonts of a page.",
  },
  examples: ["font-pairing-picker-choose", "font-pairing-picker-apply", "font-pairing-picker-one"],
  exampleTitles: {
    "font-pairing-picker-choose": "Six pairs",
    "font-pairing-picker-apply": "A page that takes the pair at once",
    "font-pairing-picker-one": "One small page alone",
  },
  notes: [
    {
      id: "apply",
      title: "Setting the page in it",
      text: "The value is a pairing's id. `applyFontPairing` sets the fonts of a pairing on an element, in the variables that Tailwind and this library read: `--font-heading`, `--font-sans`, `--font-serif` and `--font-mono`. With a `source` it loads them first. It returns a promise of a function that takes them off and puts back what the element had, and fails without changing anything when a font can't be had.",
      code: "const undo = await applyFontPairing(pairing, document.documentElement, {\n  fonts: fontList,\n  source,\n});",
    },
    {
      id: "together",
      title: "Both fonts at once",
      text: "A card loads its fonts when it comes near the window, and changes once when all of them are there. So nobody judges half a pair. Each line has its height from the start, and the cards keep theirs.",
    },
    {
      id: "how-many",
      title: "How many",
      text: "Up to about thirty can be compared. With more, group them by use, such as shops, books and tools, and show one group at a time. Font List weighs about 30 kB, so an app with a few pairs of its own had better pass only the fonts of these.",
    },
    {
      id: "languages",
      title: "Other languages",
      text: "With `lang`, a pairing whose fonts lack the script of that language says so, such as Latin only. A pairing may have a font for one more script, as Hindi and Arabic ones do. Your own words in that language are set in it.",
    },
  ],
  props: [
    {
      component: "FontPairingPicker",
      rows: pickerRows,
      inherits: everyPropOf("radio-group", "Base UI RadioGroup"),
    },
    {
      component: "FontPairingPreview",
      rows: previewRows,
      inherits: {
        text: "Also takes",
        label: "every prop of a div",
        href: "https://react.dev/reference/react-dom/components/common",
      },
    },
  ],
  variants: {
    axes: { sample: ["article", "interface", "product"], size: ["sm", "md"] },
  },
  keyboard: [
    { keys: "Tab", action: "To the chosen pair, and on to a button that tries again." },
    { keys: "Arrow keys", action: "To the next pair, and choose it." },
    { keys: "Space", action: "Chooses the pair that has the focus." },
  ],
  accessibility:
    "A radio group, which needs a name. Each choice is named by its title and described by its fonts. The small page is only a picture for screen readers, and nothing in it takes the focus. The chosen card has its radio button filled as well as another border.",
  motion: "Nothing moves. The fonts of a card change once, without moving its lines.",
  variables: [
    {
      name: "--glowyx-font-pairing-picker-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a preview that stands alone.",
      part: "font-pairing-preview",
    },
    {
      name: "--glowyx-font-pairing-picker-pad",
      default: "1.25rem",
      description: "The space inside a preview.",
      part: "font-pairing-preview",
    },
  ],
} as const satisfies Item;
