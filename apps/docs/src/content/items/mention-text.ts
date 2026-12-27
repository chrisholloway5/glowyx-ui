import type { MentionTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<MentionTextOwnProps> = {
  value: {
    type: "string",
    description:
      'Required. The stored text, such as "Thanks @[Ada](user:12)". An empty one draws nothing.',
  },
  renderMention: {
    type: "(mention: Mention) => ReactNode",
    description:
      "Draws a mention: a link, a button, or the name somebody has now. The tint stays around it. Return undefined to leave a mention as it is. A mention has a trigger, an id and a label.",
  },
  variant: {
    type: '"tint" | "plain"',
    default: '"tint"',
    description: "A soft colour behind each mention, or only heavier letters.",
  },
  triggers: {
    type: "readonly string[]",
    default: '["@", "#", "/"]',
    description: "The signs that begin a mention. After any other sign, the text stays text.",
  },
};

export default {
  kind: "component",
  id: "mention-text",
  title: "Mention Text",
  description: "Shows a stored text with its mentions as names or links, on a server too.",
  category: "forms",
  keywords: ["mentions", "at mention", "tag people", "comment text", "hashtag", "user tag"],
  imports: ["MentionText"],
  usage: '<MentionText value="Thanks @[Ada](user:12), see #[Launch](topic:3)." />',
  examples: [
    "mention-text-basic",
    "mention-text-links",
    "mention-text-cards",
    "mention-text-names",
  ],
  exampleTitles: {
    "mention-text-links": "Names that lead somewhere",
    "mention-text-cards": "A card on each name",
    "mention-text-names": "Somebody has a new name",
  },
  notes: [
    {
      id: "format",
      title: "How a mention is stored",
      text: "The text is plain, so any column holds it. A mention is its sign, the name in brackets and an id of yours in parentheses. Write one with `formatMention`, which escapes brackets in a name, and read a text with `parseMentions`, which gives its pieces in order.",
      code: 'formatMention({ trigger: "@", id: "user:12", label: "Ada" });\n// "@[Ada](user:12)"\n\nparseMentions("Thanks @[Ada](user:12)!");\n// ["Thanks ", { trigger: "@", id: "user:12", label: "Ada" }, "!"]',
    },
    {
      id: "notices",
      title: "Telling people that they were named",
      text: "Do it on the server, from the text that was saved. The component's file has no `use client`, so `parseMentions` works there. Check that whoever wrote may mention each id: anybody can send a text with any id in it.",
      code: 'const told = parseMentions(comment)\n  .filter((part) => typeof part !== "string")\n  .filter(({ trigger }) => trigger === "@")\n  .map(({ id }) => id);',
    },
    {
      id: "safe",
      title: "Markup stays text",
      text: "Nothing in the text is read as HTML or Markdown, so a comment can't bring a script. A damaged mention shows as it was typed. When you make a link out of an id, put it through `encodeURIComponent` as the example does, and never use it as a whole address.",
    },
  ],
  props: [
    {
      component: "MentionText",
      rows: ownProps,
      inherits: {
        text: "Draws a paragraph, and takes any of its attributes. More on render in",
        label: "Base UI's useRender",
        href: "https://base-ui.com/react/utils/use-render",
      },
    },
  ],
  variants: {
    axes: { variant: ["tint", "plain"], content: ["person", "topic", "command"] },
  },
  accessibility:
    'A mention is read as part of the sentence, with its sign. The sign and the heavier letters mark it as well as the colour. A name in a script that runs the other way keeps its own order, and the words around it theirs. Where people write in several languages, pass `dir="auto"`. If you draw a link or a button, the name is its name: give it no other.',
  variables: [
    {
      name: "--glowyx-mention-text-fill",
      type: "color",
      default: "var(--primary)",
      description: "The tint of a mention, and the text on it.",
      part: "mention-text-mention",
    },
  ],
} as const satisfies Item;
