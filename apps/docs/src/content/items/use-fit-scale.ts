import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-fit-scale",
  title: "useFitScale",
  description: "Gives the factor that fits a screen of a fixed width into the room it has.",
  category: "hooks",
  keywords: ["scale to fit", "preview", "thumbnail", "transform scale", "slide", "fit to width"],
  imports: ["useFitScale"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage:
    'export function Preview({ children }: { children: React.ReactNode }) {\n  const box = useRef<HTMLDivElement>(null);\n  const scale = useFitScale(box, 1280);\n\n  return (\n    <div ref={box} className="relative aspect-video overflow-hidden">\n      <div\n        className="absolute start-0 top-0 h-[720px] w-[1280px] origin-top-left rtl:origin-top-right"\n        style={{ transform: `scale(${scale})` }}\n      >\n        {children}\n      </div>\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-fit-scale-basic", "use-fit-scale-never-larger"],
  exampleTitles: {
    "use-fit-scale-basic": "A preview of a page",
    "use-fit-scale-never-larger": "Smaller, never larger",
  },
  notes: [
    {
      id: "room",
      title: "The room it takes",
      text: "A transform changes how content looks and not the room it takes. So give the box its own height, by `aspect-ratio` or a class, and `overflow-hidden`. Scale from the corner where the text begins: `origin-top-left`, and `rtl:origin-top-right`.",
    },
    {
      id: "first-picture",
      title: "Right from the first picture",
      text: "A server doesn't know how wide the box will be. Say how wide it is when there is room enough, as `initialWidth`, and most visitors see nothing move. In a narrower place the factor is put right before the hook's first paint.",
      code: "const scale = useFitScale(box, 1280, { initialWidth: 640 });",
    },
    {
      id: "media-queries",
      title: "What is inside",
      text: "Give the content its width in px: one in rem grows with the reader's text size, and the factor would be wrong. The content is laid out at that width, but its media queries still see the window. Use container queries in what should look like a wide page on a phone.",
    },
  ],
  signature:
    "useFitScale(ref: RefObject<Element | null>, naturalWidth: number, options?: UseFitScaleOptions): number",
  parameters: {
    ref: {
      type: "RefObject<Element | null>",
      description: "The box the content has to fit. Its width counts between the paddings.",
    },
    naturalWidth: {
      type: "number",
      description: "How wide the content is laid out, in px.",
    },
    "options.initialWidth": {
      type: "number",
      default: "naturalWidth",
      description:
        "The width of the box when there is room enough, in px. The server and the first render go by it.",
    },
    "options.max": {
      type: "number",
      description:
        "The factor is never above this: `1` never enlarges. Without it the content grows in a wide box.",
    },
  },
  returns: {
    type: "number",
    description:
      "For `transform: scale()`, rounded to a thousandth, so that a width that flickers by parts of a pixel renders nothing. While the box is hidden it stays as it was.",
  },
  accessibility:
    'Text that is scaled down is a picture of a page and not text to be read. Give the box `role="img"` and an `aria-label` that says what it shows, and make what is inside `inert` if it could take the focus. Offer the real thing nearby, such as a link that opens it.',
} as const satisfies Item;
