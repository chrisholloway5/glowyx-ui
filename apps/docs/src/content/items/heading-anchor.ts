import type { AnchorHeadingOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<AnchorHeadingOwnProps> = {
  id: {
    type: "string",
    description:
      "Its address on the page. By default headingId() of its words. A heading without words, such as a logo, needs one.",
  },
  mark: {
    type: '"hash" | "link" | "none"',
    default: '"hash"',
    description: "The sign beside it. With none it only has an address.",
  },
  markSide: {
    type: '"start" | "end"',
    default: '"end"',
    description:
      "Where the sign stands: behind the last word, or in the margin before the first one. In windows under 768 px it is always behind.",
  },
  action: {
    type: '"copy" | "go"',
    default: '"copy"',
    description:
      "What a press does: it copies the whole address, or goes to the heading as a link does.",
  },
  copyLabel: {
    type: "string",
    default: '"Copy link to this section"',
    description: "What the sign is for, with action copy.",
  },
  copiedLabel: {
    type: "string",
    default: '"Copied"',
    description: "What it says once the address is on the clipboard.",
  },
  errorLabel: {
    type: "string",
    default: '"Not copied"',
    description: "What it says when the browser refuses. The page then goes to the heading.",
  },
  goLabel: {
    type: "string",
    default: '"Link to this section"',
    description: "What the sign is for, with action go.",
  },
};

export default {
  kind: "component",
  id: "heading-anchor",
  title: "Heading Anchor",
  description: "A heading with an address of its own and a button that copies the link to it.",
  category: "typography",
  keywords: [
    "permalink",
    "deep link",
    "copy link",
    "hash link",
    "slug",
    "documentation",
    "anchor link",
  ],
  imports: ["AnchorHeading"],
  usage: "<AnchorHeading level={2}>Install the package</AnchorHeading>",
  examples: [
    "heading-anchor-basic",
    "heading-anchor-in-the-margin",
    "heading-anchor-own-ids",
    "heading-anchor-docs-page",
  ],
  exampleTitles: {
    "heading-anchor-in-the-margin": "The sign in the margin",
    "heading-anchor-own-ids": "The same heading twice",
    "heading-anchor-docs-page": "With a table of contents",
  },
  notes: [
    {
      id: "ids",
      title: "The id",
      text: "`headingId` makes it out of the words: Install the package is `install-the-package`. Letters of every language stay, so a heading in Japanese has an address too. It gives the same on a server and in a browser, and it can be called in both, for a table of contents or a link from another page.",
      code: 'import { headingId } from "glowyx-ui";\n\nconst place = headingId("Read the meter");\n\n<a href={"/guide#" + place}>Read the meter</a>',
    },
    {
      id: "same-words",
      title: "The same words twice",
      text: "Two headings with the same words get the same id, and a link leads to the first. Make one Set for the page and give each heading `headingId(text, taken)`: the second one ends in `-2`. While you build the app, the console tells of an id that is there twice.",
    },
    {
      id: "in-a-text",
      title: "In a text from Markdown",
      text: "Give it to your engine for the headings. An id that the engine has made stays.",
      code: "const components = {\n  h2: (props) => <AnchorHeading level={2} {...props} />,\n  h3: (props) => <AnchorHeading level={3} {...props} />,\n};",
    },
    {
      id: "below-a-bar",
      title: "Below a bar that sticks",
      text: "Whoever follows the link sees the heading below the bar and not under it, when the page says how high its bar is: set `--glowyx-sticky-top` on the page. App Shell, Site Page and useEdgeInset do so by themselves.",
    },
    {
      id: "margin",
      title: "Room for the margin",
      text: "With `markSide` start the sign stands outside of the text and needs 28 pixels there. Leave them free, for example with `md:ps-8` around the text.",
    },
    {
      id: "pressed",
      title: "What a press does",
      text: "It copies the address of the page with everything in it, and puts it into the address bar without a jump and without a step for the Back button. If the browser refuses to copy, the page goes to the heading, and the address can be copied from the bar.",
    },
  ],
  props: [
    {
      component: "AnchorHeading",
      rows: ownProps,
      inherits: {
        text: "Also takes the props of Heading, but not lines. className and style go to the row of heading and sign, everything else to the heading. See",
        label: "Heading",
        href: "/docs/components/heading/",
      },
    },
  ],
  picture: { hover: "Set up a print shop" },
  variants: {
    axes: { mark: ["hash", "link", "none"], markSide: ["start", "end"] },
    except: [
      { when: { mark: ["none"], markSide: ["start"] }, why: "There is no sign to be anywhere." },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the sign, which shows itself then." },
    { keys: "Enter, Space", action: "Copies the link. With action go, Enter follows it." },
  ],
  accessibility:
    "The sign stands beside the heading and not in it, so a list of headings reads their words alone. Its name holds the heading: Copy link to this section Install the package. It shows under the mouse, with the focus, and always on touch screens. That the link is copied is said to screen readers too.",
} as const satisfies Item;
