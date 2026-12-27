import type { AccessListLinkOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<AccessListLinkOwnProps> = {
  link: {
    type: "{ right: string | null; url: string; until?: string; password?: boolean }",
    description: "The link. right is null while only the people on the list get in.",
  },
  rights: {
    type: "{ id: string; label: string; hint?: string }[]",
    description: "What the link can give.",
  },
  onLinkChange: {
    type: "(next: AccessLink) => unknown",
    description:
      "Runs with the link as it should be. A rejected promise shows its message. Without it the link is text.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text and the controls.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of days." },
  labels: {
    type: "Partial<AccessListLabels>",
    description:
      "The words, for another language: link, linkOff, address, password, until and failed.",
  },
};

export default {
  kind: "component",
  id: "access-list-link",
  title: "Access List Link",
  description: "Who gets in with a link, and the address to copy.",
  category: "data-display",
  keywords: ["share link", "public link", "anyone with the link", "link settings"],
  imports: ["AccessListLink"],
  usage:
    'export function Link() {\n  return <AccessListLink link={{ right: "view", url: "https://example.com/s/1" }} rights={[{ id: "view", label: "Can view" }]} />;\n}',
  examples: ["access-list-link-basic"],
  notes: [
    {
      id: "server",
      title: "The link is yours",
      text: "Make the address, its password and its end on the server, and check them there.",
    },
  ],
  props: [{ component: "AccessListLink", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["md", "sm", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Goes to the right, the address, its button and the password switch." },
  ],
  accessibility:
    "The right of the link is a select named after it. The address is a read-only field with a button that copies it.",
} as const satisfies Item;
