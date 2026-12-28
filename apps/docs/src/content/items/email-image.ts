import type { EmailAvatarRowOwnProps, EmailImageOwnProps, EmailLogoOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { emailPartNote } from "../shared/emails.ts";
import type { PropDocs, PropRow } from "../types.ts";

const space: PropRow = {
  type: "number",
  default: "16",
  description: "The space below it, in px.",
};

const image: PropDocs<EmailImageOwnProps> = {
  src: {
    type: "string",
    description:
      "A whole address, with https://. A PNG, JPEG or GIF: Outlook on Windows shows no WebP.",
  },
  srcDark: {
    type: "string",
    description: "Another picture for programs that are dark. Many show the first one there too.",
  },
  alt: {
    type: "string",
    description:
      'What it shows, for whoever doesn\'t see it: many programs block pictures at first. "" for decoration.',
  },
  width: {
    type: "number",
    description:
      "How wide it is in the email, in px. It gets narrower with its column. Save the picture at twice that, for sharp screens.",
  },
  height: {
    type: "number",
    description:
      "How high it is then. With it, the place keeps its size while the picture is blocked, in programs that know aspect-ratio. In others, such as Gmail, it may be as high as its words.",
  },
  href: {
    type: "string",
    description: "Makes it a link. Its name is alt, so that says where it leads.",
  },
  rounded: { type: "boolean", default: "true", description: "With the corners of the theme." },
  background: {
    type: "string",
    description:
      'The colour of its place while it is blocked. "transparent" for a picture that is see-through. Default: the ground of the mail.',
  },
  space,
};

const logo: PropDocs<EmailLogoOwnProps> = {
  name: {
    type: "string",
    description:
      "Your name. It stands there in bold type while pictures are blocked, or when there is no src.",
  },
  src: { type: "string", description: "A whole address, with https://." },
  srcDark: { type: "string", description: "A light one for programs that are dark." },
  width: { type: "number", default: "120", description: "How wide it is, in px." },
  height: { type: "number", description: "How high it is, in px." },
  href: { type: "string", description: "Your site." },
  space,
};

const row: PropDocs<EmailAvatarRowOwnProps> = {
  people: {
    type: "readonly { name: string; src?: string }[]",
    description: "Who is in it. Whoever has no picture gets initials.",
  },
  size: { type: "number", default: "36", description: "How large each is, in px." },
  limit: {
    type: "number",
    default: "4",
    description: "How many are drawn. The others are counted.",
  },
  moreLabel: {
    type: "(count: number) => string",
    description:
      'What the count is called when it is read out, and in the text version. Default "and 3 more".',
  },
  space,
};

export default {
  kind: "component",
  id: "email-image",
  title: "Email Image",
  description: "A picture in an email that still says something while pictures are blocked.",
  category: "media",
  keywords: ["email picture", "email logo", "alt text", "dark logo", "email avatars"],
  needs: ["email-frame"],
  imports: ["EmailImage"],
  usage:
    '<EmailImage\n  src="https://alder.example/mail/loaf.jpg"\n  alt="A loaf of rye, cut open"\n  width={544}\n  height={306}\n/>',
  examples: ["email-image-basic", "email-image-blocked", "email-image-logo", "email-image-people"],
  exampleTitles: {
    "email-image-blocked": "While pictures are blocked",
    "email-image-logo": "A logo for light and dark",
    "email-image-people": "Who is coming",
  },
  notes: [
    {
      id: "size",
      title: "Its size",
      text: 'Give it the size it has in the email, and save the file at twice that. A card of 600px has room for 544px between the edges of an `EmailSection`. With `padding="none"` it reaches from edge to edge: 600px, and `rounded={false}`.',
    },
    {
      id: "dark",
      title: "In the dark",
      text: "`srcDark` is for programs that heed `prefers-color-scheme`, such as Apple Mail. Gmail shows `src` there too. So a logo needs a thin light edge, or a ground of its own, to be seen on both.",
    },
  ],
  props: [
    {
      component: "EmailImage",
      rows: image,
      inherits: emailPartNote("table"),
    },
    {
      component: "EmailLogo",
      rows: logo,
      inherits: emailPartNote("table"),
    },
    {
      component: "EmailAvatarRow",
      rows: row,
      inherits: emailPartNote("table"),
    },
  ],
  variants: {
    axes: {
      rounded: ["yes", "no"],
      state: ["shown", "blocked"],
    },
  },
  accessibility:
    'Every picture has to say what it shows. With `alt=""` it is decoration, which a screen reader skips and which is never a link. Of two pictures for light and dark, only the one in sight is read out. Initials are read as the whole name where a program keeps `aria-label`, as Gmail and Apple Mail do.',
} as const satisfies Item;
