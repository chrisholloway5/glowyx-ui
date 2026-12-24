import type { ContainerBleedOwnProps, ContainerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const containerProps: PropDocs<ContainerOwnProps> = {
  size: {
    type: '"prose" | "sm" | "md" | "lg" | "xl" | "full"',
    default: '"lg"',
    description:
      "The most room its content takes: prose 65 characters, sm 40rem, md 56rem, lg 72rem, xl 90rem, full all there is. The gutter comes on top.",
  },
  gutter: {
    type: "Responsive<number | string>",
    default: "{ base: 4, sm: 6, lg: 8 }",
    description:
      "The least room at both sides. Where a phone's notch needs more, it gets more. A Container in another one has none, whatever it says.",
  },
  align: {
    type: '"center" | "start"',
    default: '"center"',
    description: "Where it stands when there is more room than it takes.",
  },
  measured: {
    type: "boolean",
    default: "false",
    description:
      'Makes it a container in the sense of CSS, which a Stack with respondTo="container" goes by. Its width can then no longer come from its content.',
  },
};

const bleedProps: PropDocs<ContainerBleedOwnProps> = {
  reach: {
    type: '"gutter" | "screen"',
    default: '"gutter"',
    description:
      "How far it goes: gutter over the room at the sides, so to the edges of a phone, screen over all of what the Container stands in.",
  },
  inset: {
    type: "boolean",
    default: "false",
    description:
      "Gives its content the room at the sides back, so that only the background goes further and the text lines up with the rest.",
  },
};

export default {
  kind: "component",
  id: "container",
  title: "Container",
  description: "Keeps a page's content at a readable width, with a margin at the sides.",
  category: "layout",
  keywords: ["max width", "wrapper", "page width", "gutter", "full bleed", "section", "centre"],
  imports: ["Container"],
  usage:
    'export function Page() {\n  return (\n    <Container render={<main />} className="py-12">\n      <h1>Orders</h1>\n    </Container>\n  );\n}',
  examples: ["container-basic", "container-prose", "container-bleed", "container-nested"],
  exampleTitles: {
    "container-basic": "A header, a page and a footer",
    "container-prose": "An article",
    "container-bleed": "Over the margins",
    "container-nested": "One in another",
  },
  notes: [
    {
      id: "only-the-width",
      title: "Only the width",
      text: "A Container adds no space above or below. Give it padding, or make it a Stack with `render`, which also spaces what is in it. The background of a section belongs on an element around the Container, so that the colour goes to the edges and the text doesn't.",
      code: '<section className="bg-muted">\n  <Container render={<Stack gap={6} />} className="py-12">\n    …\n  </Container>\n</section>',
    },
    {
      id: "to-the-screen",
      title: "A bleed to the screen",
      text: 'Put a `ContainerBleed` with `reach="screen"` straight into the Container. Further in, in a Stack of its own for example, it goes only over the margins. It takes the width of what the Container stands in: beside a sidebar it ends at the sidebar, and a scrollbar is never counted in. For that the Container becomes a grid of one column, so its children don\'t share their margins: space them with a gap, or from one side only.',
    },
    {
      id: "own-width",
      title: "A width of your own",
      text: "Set the variable `--glowyx-container-width`, on one Container in a class or in `style`. Bleeds follow it, which they wouldn't with a `max-w-` class.",
      code: '<Container className="[--glowyx-container-width:64rem]">…</Container>',
    },
  ],
  props: [
    { component: "Container", rows: containerProps, inherits: partsNote },
    { component: "ContainerBleed", rows: bleedProps },
  ],
  variants: {
    axes: {
      size: ["prose", "sm", "md", "lg", "xl", "full"],
      align: ["center", "start"],
    },
    except: [
      {
        when: { size: ["full"], align: ["start"] },
        why: "What takes all the room has no place to choose.",
      },
    ],
  },
  accessibility:
    "A plain `div` without a role. Pass `render={<main />}`, `<section />` or `<article />` where it is one. Lines of 65 characters are easy to read, and since that width is counted in characters it grows with the size of the text. At 400% zoom only the margin at the sides is left. What is wider than the Container, such as a table, needs an element around it that scrolls by itself.",
} as const satisfies Item;
