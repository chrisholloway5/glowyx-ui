import type { ImageTrailOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const imageTrailProps: PropDocs<ImageTrailOwnProps> = {
  images: {
    type: "readonly { src: string; alt?: string }[]",
    description:
      "The pictures. An alt is taken, so that a gallery's list fits, and not read out: see label.",
  },
  items: {
    type: "readonly ReactNode[]",
    description:
      "Small things to leave behind instead of pictures, such as cards. Nothing in them can be pressed.",
  },
  every: {
    type: "number",
    default: "90",
    description: "How far the pointer goes from one to the next, in pixels, from 16 to 1000.",
  },
  size: {
    type: "number",
    default: "160",
    description:
      "The width of one, in pixels, from 24 to 600. Never more than 40% of the section's.",
  },
  life: {
    type: "number",
    default: "0.9",
    description: "How long one can be seen, in seconds, from 0.2 to 10.",
  },
  max: {
    type: "number",
    default: "8",
    description: "At most so many can be seen at once, from 1 to 24.",
  },
  turn: {
    type: "number",
    default: "6",
    description: "How far one may lean to either side, in degrees, from 0 to 45.",
  },
  order: {
    type: '"in-turn" | "scattered"',
    default: '"in-turn"',
    description: "In the order of the list, or mixed: always in the same way.",
  },
  rest: {
    type: "number",
    default: "3",
    description: "How many lie still in the section while no pointer is in it, from 0 to 8.",
  },
  label: {
    type: "string",
    description: "For pictures that carry meaning: one sentence that says what they all show.",
  },
};

export default {
  kind: "effect",
  id: "image-trail",
  title: "Image Trail",
  description: "Pictures that appear along the pointer's way and fade behind it.",
  category: "interactive-effects",
  keywords: [
    "cursor image trail",
    "mouse trail",
    "hover images",
    "portfolio hero",
    "pictures follow cursor",
  ],
  imports: ["ImageTrail"],
  usage:
    'const work = [{ src: "/work/1.jpg" }, { src: "/work/2.jpg" }, { src: "/work/3.jpg" }];\n\nexport function Studio() {\n  return (\n    <ImageTrail\n      images={work}\n      style={{ display: "grid", placeItems: "center", minHeight: "24rem" }}\n    >\n      <h1 style={{ padding: "1rem", background: "var(--background)" }}>Our work</h1>\n    </ImageTrail>\n  );\n}',
  notes: [
    {
      id: "words",
      title: "Words in front",
      text: "The pictures pass behind the children. Give the words a background, such as `bg-background` with some padding, or nobody can read them over a picture.",
    },
    {
      id: "phones",
      title: "On phones",
      text: "A finger scrolls the page and leaves no trail. The `rest` pictures lie round the edge of the section there, and everywhere until a pointer comes in. With `rest={0}` people on phones see the words alone.",
    },
    {
      id: "which-pictures",
      title: "Which pictures",
      text: "Five to ten small files, about twice as wide as `size`. The browser loads them when the section comes near. One that isn't there yet is passed over, so an empty box never shows.",
    },
    {
      id: "meaning",
      title: "Pictures people need",
      text: "Somebody with a keyboard, a phone or a screen reader never sees the trail. If the pictures matter, show them in a gallery as well.",
    },
  ],
  examples: ["image-trail-studio", "image-trail-products", "image-trail-cards"],
  exampleTitles: {
    "image-trail-studio": "Behind a heading",
    "image-trail-products": "Cut-out things",
    "image-trail-cards": "Cards instead of pictures",
  },
  props: [{ component: "ImageTrail", rows: imageTrailProps, inherits: renderNote("div") }],
  variants: {
    axes: {
      rest: [0, 3, 5],
      size: [64, 96, 128],
    },
    except: [
      {
        when: { rest: [0], size: [64, 128] },
        why: "Without still pictures nothing shows until a pointer comes in, whatever the size.",
      },
    ],
  },
  accessibility:
    "The pictures are decoration and hidden from screen readers. With label they are one image with that name. Nothing in them can be reached with Tab. Every press goes through to what is in front, and nothing new comes up while the pointer is over a link or a button. At most three pictures a second come up over the same place, so nothing flashes.",
  motion:
    "Pictures come by distance, so a still pointer leaves none and a quick one leaves an even track. No more than max are seen at once, and nothing is added to the page on the way. With reduced motion only the still pictures show.",
  variables: [
    {
      name: "--glowyx-image-trail-radius",
      type: "radius",
      default: "calc(var(--radius, 1rem) * .75)",
      description: "The corner of a picture.",
      part: ">img",
    },
  ],
} as const satisfies Item;
