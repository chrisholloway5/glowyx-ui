import type { FigureCaptionOwnProps, FigureCreditOwnProps, FigureOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const figure: PropDocs<FigureOwnProps> = {
  caption: {
    type: '"below" | "overlay" | "beside"',
    default: '"below"',
    description:
      "Where the caption stands: under the picture, on its lower edge, or next to it. On a figure under 30rem wide the last two go below.",
  },
  align: {
    type: '"start" | "center" | "end"',
    default: '"start"',
    description:
      "Where a picture narrower than the figure stands, and the words under it. With the caption beside it, the side the picture is on: start or end.",
  },
  width: {
    type: '"text" | "wide" | "full"',
    default: '"text"',
    description:
      "How far it reaches out of the column of text. The article says how wide the last two are; see below. Without that they are as wide as the text.",
  },
};

const caption: PropDocs<FigureCaptionOwnProps> = {
  number: {
    type: "ReactNode",
    description: "Its number in a paper or a manual, such as “Figure 3”, before the text.",
  },
};

const credit: PropDocs<FigureCreditOwnProps> = {
  href: {
    type: "string",
    description: "Where the licence or the maker is found. The whole credit is then a link.",
  },
};

export default {
  kind: "component",
  id: "figure",
  title: "Figure",
  description: "A picture, chart or video with its caption and the credit it needs.",
  category: "media",
  keywords: ["figcaption", "caption", "photo credit", "article image", "full bleed", "numbered"],
  imports: ["Figure", "FigureCaption", "FigureCredit"],
  usage:
    '<Figure>\n  <Image src="/mill.jpg" alt="A brick windmill in a wheat field" ratio="video" />\n  <FigureCaption>\n    The mill at Ostrand, built in 1822.\n    <FigureCredit>Photo: Ida Holm</FigureCredit>\n  </FigureCaption>\n</Figure>',
  examples: ["figure-basic", "figure-beside", "figure-overlay", "figure-numbered"],
  exampleTitles: {
    "figure-beside": "Wider than the text, with the caption beside it",
    "figure-overlay": "The caption on a wide photo",
    "figure-numbered": "A table and a chart in a paper",
  },
  props: [
    { component: "Figure", rows: figure, inherits: renderNote("figure") },
    { component: "FigureCaption", rows: caption, inherits: partsNote },
    { component: "FigureCredit", rows: credit },
  ],
  variants: {
    axes: {
      caption: ["below", "overlay", "beside"],
      align: ["start", "center", "end"],
      width: ["text", "wide", "full"],
    },
    except: [
      {
        when: { caption: ["beside"], width: ["text"] },
        why: "A column of text is mostly too narrow for two things side by side.",
      },
      {
        when: { caption: ["beside"], align: ["center"] },
        why: "Beside its caption, a picture stands at the start or at the end.",
      },
      {
        when: { width: ["full"], align: ["center", "end"], caption: ["below", "overlay"] },
        why: "A picture that takes all the room has no side to stand on.",
      },
    ],
  },
  notes: [
    {
      id: "reach",
      title: "Out of the column",
      text: "Two variables on the article say how wide the figures in it may be. Put `@container` on the box around the column and measure in `cqw`, hundredths of that box. A width of `100vw` counts the scrollbar in, and the page then scrolls sideways.",
      code: '<main className="@container">\n  <article className="mx-auto max-w-prose [--glowyx-figure-full:100cqw] [--glowyx-figure-wide:min(100cqw,60rem)]">\n    <Figure width="wide">…</Figure>\n  </article>\n</main>',
    },
    {
      id: "overlay",
      title: "When a caption covers the picture",
      text: "On the picture there is room for one or two sentences. A caption of more than about 220 letters, a figure under 30rem, paper and forced colours have it below. The picture has to fill the figure: give a smaller one its width on `Figure`, not on the picture.",
    },
    {
      id: "order",
      title: "Where the caption goes",
      text: "`FigureCaption` is the first or the last child of `Figure`, never in a box of its own, or it no longer names the figure. First, it stands above, as tables have it. Two pictures that share a caption go into one element, such as a Grid.",
    },
  ],
  accessibility:
    "The caption names the figure natively. It doesn't replace the alt of the picture: the alt says what can be seen, the caption why the picture is here. If they would say the same, change the alt. The words on a picture have a dark ground of their own and keep 4.5:1 on a white one.",
} as const satisfies Item;
