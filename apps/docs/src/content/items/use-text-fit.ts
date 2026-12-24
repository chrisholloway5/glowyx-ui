import type { UseTextFitOptions, UseTextFitReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTextFitOptions> = {
  min: {
    type: "number",
    default: "16",
    description: "The smallest size, in px at the browser's normal text size.",
  },
  max: {
    type: 'number | "inherit"',
    default: "160",
    description:
      "The largest size, in the same px. inherit is the size of the text around: the text then only shrinks.",
  },
  lines: {
    type: "number",
    default: '1, or no limit with by="box"',
    description: "At most so many lines.",
  },
  by: {
    type: '"width" | "box"',
    default: '"width"',
    description: "What the text has to fit into: the width of the box, or its width and height.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Stops the measuring, and keeps the last size.",
  },
  fluid: {
    type: "boolean",
    default: "false",
    description:
      "Set it when the box is a container (container-type: inline-size). The size of a single line is then written as a part of the box's width, and the browser follows that by itself.",
  },
  text: {
    type: "string",
    description:
      "The text, if you have it as such: a size is guessed from it for the server's picture. It needs fluid.",
  },
  onFit: {
    type: "(fit: TextFit) => void",
    description: "Called with a new size after it is drawn: { size, fits }.",
  },
};

const rows: PropDocs<UseTextFitReturn> = {
  ref: { type: "RefCallback<HTMLElement>", description: "Goes on the text." },
  boxRef: {
    type: "RefCallback<HTMLElement>",
    description:
      "Goes on what the text has to fit into, if that isn't the element around the text.",
  },
  size: {
    type: "number | null",
    description:
      "The size in px at the browser's normal text size. null on a server and before the first measuring.",
  },
  fontSize: { type: "string", description: "The size for style.fontSize, in rem." },
  fits: {
    type: "boolean",
    description: "false when the text is too long even at min. Let it wrap then.",
  },
};

export default {
  kind: "hook",
  id: "use-text-fit",
  title: "useTextFit",
  description: "Finds the largest font size at which a text still fits its box.",
  category: "hooks",
  keywords: [
    "fit text",
    "auto font size",
    "text to container width",
    "shrink text",
    "largest font size",
    "measure text",
  ],
  imports: ["useTextFit"],
  usage:
    'export function Title({ children }: { children: string }) {\n  const { ref, fontSize, fits } = useTextFit({ min: 24, max: 96 });\n\n  return (\n    <div>\n      <h1 ref={ref} style={{ fontSize, whiteSpace: fits ? "nowrap" : undefined }}>\n        {children}\n      </h1>\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-text-fit-headline", "use-text-fit-box"],
  exampleTitles: {
    "use-text-fit-headline": "A title that you type",
    "use-text-fit-box": "A sentence that fills a box",
  },
  notes: [
    {
      id: "fit-text",
      title: "Fit Text does this for you",
      text: "For a headline, a name or a figure take the component Fit Text: it is this hook with the right CSS around it. The hook is for text that you draw yourself, or for when you need the number.",
    },
    {
      id: "the-box",
      title: "The box must not follow the text",
      text: 'The text is made to fit the box, so the box can\'t be made to fit the text. By default it is the parent. Its width must come from somewhere else: from its column, or from `flex-1` in a row. With `by="box"` it also needs a height.',
    },
    {
      id: "min",
      title: "Too long at the smallest size",
      text: "Below `min` it doesn't go. `fits` is then `false`: take `nowrap` away, and the text wraps instead of being cut off.",
    },
    {
      id: "first-picture",
      title: "On a server",
      text: "A server can't measure, so the text begins at `min`. To begin near the right size, make the box a container and pass the text. `fontSize` is then a part of the box's width, first by the letters and later exactly.",
      code: '<div style={{ containerType: "inline-size" }}>\n  <h1 ref={ref} style={{ fontSize }}>{title}</h1>\n</div>\n\n// const { ref, fontSize } = useTextFit({ fluid: true, text: title });',
    },
  ],
  signature: "useTextFit(options?: UseTextFitOptions): UseTextFitReturn",
  parameters: {
    "options.min": options.min,
    "options.max": options.max,
    "options.lines": options.lines,
    "options.by": options.by,
    "options.disabled": options.disabled,
    "options.fluid": options.fluid,
    "options.text": options.text,
    "options.onFit": options.onFit,
  },
  returns: {
    type: "UseTextFitReturn",
    description: "The refs for the text and its box, and the size.",
    rows,
  },
  accessibility:
    "Sizes are in rem, so they grow with the text size that readers set in their browser, and `min` with them. Choose a `min` that can be read, and let the text wrap when `fits` is false. The copy that is measured is hidden from screen readers and gone before anything is drawn.",
  motion:
    "Nothing moves. A single line is measured two or three times, several lines up to ten times. It happens again when the box changes its size, when the text changes and when a font arrives, always before the page is painted.",
  size: {
    limit: 3000,
    why: "It fits one line and several, into a width or a box, follows fonts, text and scrollbars without running in circles, and guesses a size for a server.",
  },
} as const satisfies Item;
