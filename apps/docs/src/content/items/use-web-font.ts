import type { UseWebFontOptions, UseWebFontReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseWebFontOptions> = {
  source: {
    type: "(font: WebFontRequest) => string | null | Promise<string | null>",
    description:
      "Where the font is: the address of its file (woff2, woff, ttf, otf), or of a stylesheet that has it. A text that begins with url( or local( is taken as it is. It gets family, weight, italic and text, and all else that the font you passed says. Without a source, only a font that the page or the device has is used.",
  },
  weights: {
    type: "readonly number[]",
    default: "[400]",
    description: "The weights that you need. The font is ready when all of them are.",
  },
  italic: {
    type: "boolean",
    default: "false",
    description: "Asks for the italics in place of the upright letters.",
  },
  text: {
    type: "string",
    description:
      "The only letters that you need, for a source that can cut a font down, such as a name in a list of fonts.",
  },
  fallback: {
    type: "string",
    default: "the system's fonts of the same class",
    description: "What the text is set in until the font is there, as in CSS.",
  },
  when: {
    type: "boolean",
    default: "true",
    description: "false waits, until a panel opens or something comes into view.",
  },
};

const rows: PropDocs<UseWebFontReturn> = {
  status: {
    type: '"idle" | "loading" | "ready" | "error"',
    description:
      "idle while when is false. error when the font can't be had: a file is missing, or there is no source and nobody has the font.",
  },
  fontFamily: {
    type: "string",
    description:
      "For style. The fallback, and with the font in front of it once all its weights are there.",
  },
  retry: { type: "() => void", description: "Asks once more for what failed." },
};

export default {
  kind: "hook",
  id: "use-web-font",
  title: "useWebFont",
  description: "Loads a font when it is first needed and says when it is there.",
  category: "hooks",
  keywords: [
    "load font",
    "font face",
    "web font",
    "lazy font",
    "custom font",
    "font loading",
    "google fonts",
  ],
  imports: ["useWebFont"],
  usage:
    // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code to show
    'export function Invitation({ text }: { text: string }) {\n  const { fontFamily } = useWebFont("Fraunces", {\n    source: ({ weight }) => `/fonts/fraunces-${weight}.woff2`,\n    weights: [400, 700],\n    fallback: "Georgia, serif",\n  });\n\n  return <p style={{ fontFamily }}>{text}</p>;\n}',
  clientUsage: true,
  examples: ["use-web-font-own-files", "use-web-font-on-demand", "use-web-font-try-again"],
  exampleTitles: {
    "use-web-font-own-files": "Files of your own",
    "use-web-font-on-demand": "When a tab opens",
    "use-web-font-try-again": "A font that fails",
  },
  notes: [
    {
      id: "when-to-use",
      title: "For fonts that people choose",
      text: "The font of your site belongs in your stylesheet or in next/font, where it comes with the page. This hook is for the others: a font that somebody picks in an editor, or one that a part of the page shows that few people open.",
    },
    {
      id: "source",
      title: "You say where fonts come from",
      text: "There is no font service behind this hook, so no address leaves your site unless you write it. Font Specimen, Font Pairing Picker and `loadWebFont` take the same function. It can fetch the address first, or give the stylesheet of a service:",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code to show
      code: "const source: WebFontSource = ({ family, weight }) =>\n  `https://fonts.example.com/css?family=${encodeURIComponent(family)}:${weight}`;",
    },
    {
      id: "once",
      title: "Each file once",
      text: "However many components ask, a file is requested once for each page, and at most four files at a time. A variable font is one file for all its weights, if you pass an entry of Font List, or `{ family, variable: true, weights }`. A font that the page has a rule for is found and not asked for again, also under the name that Fontsource gives to variable fonts. A font stays when the component that asked for it goes.",
    },
    {
      id: "no-jump",
      title: "Without a jump",
      text: "Lines may break elsewhere when the font comes. `fontFallbackCss` makes a stand-in of the same size. Put its `css` into your stylesheet, and its name in front of the fallback:",
      code: 'const { css } = fontFallbackCss("font-fraunces", { family: "Fraunces" });\n\nuseWebFont("Fraunces", { source, fallback: \'"Fraunces Fallback", Georgia, serif\' });',
    },
    {
      id: "without-react",
      title: "Without React",
      text: "`loadWebFont` does the same and returns a promise of the `font-family`. It fails when the font can't be had, and tries again what failed before.",
      code: 'button.onclick = async () => {\n  title.style.fontFamily = await loadWebFont("Fraunces", { source });\n};',
    },
    {
      id: "device",
      title: "Fonts of the device",
      text: 'With a source, a copy of the font that somebody has installed isn\'t used, since it may be old or lack the weight. To prefer it all the same, let your source say so: `local("Fraunces"), url("/fonts/fraunces.woff2")`.',
    },
  ],
  signature: "useWebFont(font: string | WebFont, options?: UseWebFontOptions): UseWebFontReturn",
  parameters: {
    font: {
      type: "string | WebFont",
      description:
        "The family's name in CSS, or an entry of Font List or System Fonts. An entry also says which weights there are, and the nearest one is asked for.",
    },
    "options.source": options.source,
    "options.weights": options.weights,
    "options.italic": options.italic,
    "options.text": options.text,
    "options.fallback": options.fallback,
    "options.when": options.when,
  },
  returns: {
    type: "UseWebFontReturn",
    description: "How far the font is, and what to write into the style.",
    rows,
  },
  accessibility:
    "The text can be read from the start: it stands in the fallback until the font is there, and stays in it when the font doesn't come. Nothing is said aloud, as nothing in the text changes.",
} as const satisfies Item;
