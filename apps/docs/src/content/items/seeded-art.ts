import type { SeededArtOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<SeededArtOwnProps> = {
  seed: {
    type: "string | number",
    description:
      "Required. What the picture is made from, such as a title or an id. The same seed always gives the same picture, and an empty text is a seed too.",
  },
  variant: {
    type: '"quilt" | "facets" | "bands" | "rings" | "maze" | "hills" | "confetti" | "blobs"',
    default: '"quilt"',
    description: "What is drawn.",
  },
  ratio: {
    type: '"square" | "wide" | "tall"',
    default: '"wide"',
    description:
      "Its shape: 1 by 1, 16 by 9 or 3 by 4. It is as wide as its parent, and a width and a height from classes win.",
  },
  tone: {
    type: '"glow" | "chart" | "primary" | "neutral"',
    default: '"glow"',
    description:
      "Which of the theme's colours it takes: the three lights, the charts' five, or shades of the primary colour or of grey.",
  },
  colors: {
    type: "readonly string[]",
    description:
      "Your own colours in place of the tone's. The seed picks up to three of them. One alone gives its shades.",
  },
  detail: {
    type: '"high" | "low"',
    default: '"high"',
    description: "Low draws a few large shapes, for 40px and less.",
  },
  label: {
    type: "string",
    description: "What a screen reader says. Without it the picture is decoration.",
  },
  initials: {
    type: "string",
    description:
      "One to three letters on a disc in the middle, for an avatar of 32px or more. Screen readers don't read them.",
  },
};

export default {
  kind: "effect",
  id: "seeded-art",
  title: "Seeded Art",
  description: "A small picture made from a name, for covers and avatars that have none.",
  category: "background-effects",
  keywords: [
    "generated avatar",
    "default cover image",
    "generative art",
    "identicon",
    "avatar from name",
    "placeholder cover",
    "pattern",
  ],
  imports: ["SeededArt"],
  usage: '<SeededArt seed="How to keep a knife sharp" className="rounded-lg" />',
  examples: [
    "seeded-art-blog",
    "seeded-art-avatars",
    "seeded-art-all-kinds",
    "seeded-art-project-cards",
    "seeded-art-long-list",
    "seeded-art-download",
  ],
  picture: { example: "seeded-art-all-kinds", whole: true },
  exampleTitles: {
    "seeded-art-blog": "Covers for a blog",
    "seeded-art-all-kinds": "One name in eight drawings",
    "seeded-art-long-list": "In a list of thousands",
    "seeded-art-download": "Save one as a file",
  },
  notes: [
    {
      id: "choosing-a-seed",
      title: "Choosing a seed",
      text: 'Take what doesn\'t change. A picture made from a title is another one once somebody corrects the title, so an id or the address of the page is the better seed. `7` and `"7"` give the same picture.',
    },
    {
      id: "what-stays-the-same",
      title: "What stays the same",
      text: "A seed keeps its drawing on every server, in every browser and in every version of the library: a new drawing gets a name of its own. The colours are the theme's, so they follow dark mode and your own tokens. Another `ratio` or `detail` is another drawing in the same colours.",
    },
    {
      id: "not-an-identity-check",
      title: "Not an identity check",
      text: "Two names can come out much alike. Don't let people tell accounts, keys or addresses apart by the picture alone.",
    },
    {
      id: "very-many",
      title: "Hundreds on one page",
      text: 'Each picture is 2 to 4 KB of markup, which adds up in a long list. For small ones take `detail="low"`, and for hundreds a Virtual List, which draws only those in view.',
    },
  ],
  props: [
    {
      component: "SeededArt",
      rows: props,
      inherits: {
        text: "Also takes className, a ref and any attribute of an svg. All of them on",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/svg",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["quilt", "facets", "bands", "rings", "maze", "hills", "confetti", "blobs"],
      ratio: ["wide", "square", "tall"],
      tone: ["glow", "chart", "primary", "neutral"],
      detail: ["high", "low"],
    },
    except: [
      {
        when: {
          tone: ["chart", "primary", "neutral"],
          variant: ["facets", "bands", "rings", "maze", "hills", "confetti", "blobs"],
        },
        why: "Another tone is drawn with the default variant only.",
      },
      {
        when: { tone: ["chart", "primary", "neutral"], ratio: ["square", "tall"] },
        why: "Another tone is drawn with the default ratio only.",
      },
      {
        when: {
          detail: ["low"],
          variant: ["facets", "bands", "rings", "maze", "hills", "confetti", "blobs"],
        },
        why: "Another detail is drawn with the default variant only.",
      },
      {
        when: { detail: ["low"], ratio: ["square", "tall"] },
        why: "Another detail is drawn with the default ratio only.",
      },
      {
        when: { detail: ["low"], tone: ["chart", "primary", "neutral"] },
        why: "Another detail is drawn with the default tone only.",
      },
    ],
  },
  size: {
    limit: 3_800,
    why: "It holds eight drawings, and a page that a server draws sends none of its code.",
  },
  accessibility:
    "Decoration by default: a screen reader passes over it, because the title or the name stands beside it. Where it stands alone, give it a `label`, and it becomes an image with that name. The initials are part of the picture and aren't read out, so write the name beside it or in `label`. They keep far more than 4.5:1 on their disc in light and dark mode, whatever is behind it. In forced colours it is drawn with thin lines in the colour of the text.",
  motion: "Nothing moves. It is plain markup from the server and needs no script.",
} as const satisfies Item;
