import type {
  LockedContentMessageOwnProps,
  LockedContentMessageProps,
  LockedContentOwnProps,
  LockedContentProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<LockedContentOwnProps & Pick<LockedContentProps, "render" | "className">> = {
  message: {
    type: "ReactNode",
    description: "Required. What stands in the way of the content: a LockedContentMessage.",
  },
  children: {
    type: "ReactNode",
    description:
      "A sample of the content, never the real thing: whatever you put here is in the page's source for anyone to read.",
  },
  locked: {
    type: "boolean",
    default: "true",
    description:
      "Whether it is locked. When it turns false, the content stays where it is and opens.",
  },
  variant: {
    type: '"fade" | "blur" | "veil" | "replace"',
    default: '"fade"',
    description:
      "How the content shows while it is locked. fade lets a text run out, with the message under it. blur and veil are for charts and tables. replace leaves only its room.",
  },
  reason: {
    type: '"sign-in" | "plan" | "permission" | "soon"',
    default: '"plan"',
    description: "Why it is locked, which sets the icon and the word a screen reader reads.",
  },
  reasonLabel: {
    type: "string",
    default: '"Needs a plan"',
    description: "That word, for another language. The default goes with the reason.",
  },
  previewHeight: {
    type: "number | string",
    default: '"12rem"',
    description: "How much of the content fade shows, in px or as a CSS length.",
  },
  align: {
    type: '"center" | "start"',
    default: '"center"',
    description: "Where the message stands, and how its text runs.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of the message." },
  unlockedLabel: {
    type: "string",
    default: '"Unlocked"',
    description: "What a screen reader hears when it opens.",
  },
  className: classNameRow,
  render: renderRow,
};

const messageRows: PropDocs<
  LockedContentMessageOwnProps & Pick<LockedContentMessageProps, "className">
> = {
  icon: {
    type: "ReactNode",
    description: "An icon in place of the one that goes with the reason, or null for none.",
  },
  className: classNameRow,
};

export default {
  kind: "component",
  id: "locked-content",
  title: "Locked Content",
  description: "Shows that something is there but needs a sign-in, a plan or a right to be used.",
  category: "feedback",
  keywords: ["paywall", "gated content", "members only", "upgrade", "blurred", "premium", "teaser"],
  imports: [
    "Button",
    "LockedContent",
    "LockedContentActions",
    "LockedContentDescription",
    "LockedContentMessage",
    "LockedContentTitle",
  ],
  usage:
    '<LockedContent\n  reason="sign-in"\n  message={\n    <LockedContentMessage>\n      <LockedContentTitle>Read on with an account</LockedContentTitle>\n      <LockedContentDescription>It takes a minute and costs nothing.</LockedContentDescription>\n      <LockedContentActions>\n        <Button>Sign in</Button>\n      </LockedContentActions>\n    </LockedContentMessage>\n  }\n>\n  {/* A sample, never the real thing. */}\n  <p>The first lines of the article.</p>\n</LockedContent>',
  examples: [
    "locked-content-article",
    "locked-content-report",
    "locked-content-no-right",
    "locked-content-unlock",
  ],
  exampleTitles: {
    "locked-content-article": "An article that goes on for members",
    "locked-content-report": "A sample chart under a veil",
    "locked-content-no-right": "Who can give access",
    "locked-content-unlock": "Opening in place",
  },
  notes: [
    {
      id: "sample-data",
      title: "Send sample data, never the real thing",
      text: "A blur hides nothing. Whatever lies under it is in the page's source, where anyone can read it with two clicks. So put the first lines, made-up numbers or a grey picture there, and let your server send the real content only to people who may see it.",
    },
    {
      id: "which-look",
      title: "Which look for what",
      text: "`fade` is for texts: people read the beginning and see that it goes on. `blur` and `veil` are for charts and tables, whose shape says enough. A blur is slow to draw on a large area, so above a million pixels it turns into a veil by itself. `replace` shows nothing of the content and keeps its room.",
    },
    {
      id: "size-of-the-content",
      title: "Long and low content",
      text: "In a table that is longer than the window, the message follows and stays in view. Over something lower than 16rem it leaves its icon out. Over something lower than 11rem it turns into one line: the icon, the title and a small button. The description is then for screen readers only, so the title has to be enough. A message that is still too long for its place makes the place higher.",
    },
    {
      id: "one-button",
      title: "Only one button",
      text: "For a single button that needs a plan, this is too much. Use the DisabledReason of Tooltip Extras.",
    },
  ],
  props: [
    {
      component: "LockedContent",
      rows,
      inherits: {
        text: "The ref and any other attribute go to the box around both. See",
        label: "the div element",
        href: "https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "LockedContentMessage",
      rows: messageRows,
      inherits: {
        text: "The other parts take a ref, className and render too. LockedContentTitle is an h3, LockedContentDescription a paragraph. See",
        label: "the div element",
        href: "https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["fade", "blur", "veil", "replace"],
      reason: ["plan", "sign-in", "permission", "soon"],
      size: ["sm", "md"],
    },
    except: [
      {
        when: {
          variant: ["blur", "veil", "replace"],
          reason: ["sign-in", "permission", "soon"],
        },
        why: "A reason only changes the icon and a word for screen readers, the same in every look.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the message's buttons, and past all that lies under it." },
  ],
  accessibility:
    "The message is a region named by its title, and says why it is there in a word. What lies under it is hidden from screen readers and can't be reached with the keyboard, so nobody lands on a control that does nothing. Nothing is announced when the page loads. When the content opens, that is said politely, and a focus that was in the message goes to the start of the content. On paper only the message is printed.",
  motion:
    "When it opens, the blur or the veil fades within 300 ms. With reduced motion it is gone at once.",
  variables: [
    {
      name: "--glowyx-locked-content-radius",
      type: "radius",
      default: "var(--glowyx-radius-popup, calc(var(--radius) * 1.25))",
      description: "The corner of the card over it.",
      part: "locked-content-message",
    },
    {
      name: "--glowyx-locked-content-width",
      default: "24rem",
      description:
        "How wide the card over it gets, unless the content is so low that the card is one line.",
      part: "locked-content-message",
    },
  ],
} as const satisfies Item;
