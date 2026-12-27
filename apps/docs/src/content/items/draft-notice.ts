import type { DraftNoticeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<DraftNoticeOwnProps & { className?: string; render?: unknown }> = {
  draft: {
    type: "{ savedAt; by?; outdated?; changes? } | null",
    description: "Required. The draft, from your store. null draws nothing.",
  },
  drafts: {
    type: "{ id; title?; savedAt; by?; outdated?; changes? }[]",
    description: "Several drafts: the newest first, and a menu chooses which the buttons act on.",
  },
  onContinue: {
    type: "(id?: string) => void | Promise<unknown>",
    description: "Required. Goes on with the draft. A rejected promise is shown.",
  },
  onCompare: {
    type: "(id?: string) => void",
    description: "Shows what differs. Without it there is no button.",
  },
  onDiscard: {
    type: "(id?: string) => void | Promise<unknown>",
    description:
      "Required. Throws the draft away: called once, when the time to undo is over, on unmount or on leaving the page.",
  },
  undoMs: { type: "number", default: "8000", description: "Milliseconds to undo." },
  variant: { type: '"inline" | "bar"', default: '"inline"', description: "bar goes across." },
  size: { type: '"sm" | "md"', default: '"md"', description: "The text's size and the room." },
  finalFocus: {
    type: "RefObject<HTMLElement | null>",
    description:
      "Where the focus goes when the notice is gone. Without it, to the first empty field of the form round it.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of the time." },
  timeZone: { type: "string", description: "Whose clock the time is." },
  now: { type: "string | number | Date", description: "The time now, for tests and examples." },
  labels: { type: "Partial<DraftNoticeLabels>", description: "Its words, for another language." },
  className: classNameRow,
  render: renderRow,
};

export default {
  kind: "component",
  id: "draft-notice",
  title: "Draft Notice",
  description: "Says that a record has an unfinished draft: go on, compare, or throw it away.",
  category: "feedback",
  keywords: ["unsaved draft", "restore draft", "autosave", "resume editing", "discard draft"],
  imports: ["DraftNotice"],
  usageImports: [{ from: "./api", names: ["draft", "restore", "remove"] }],
  clientUsage: true,
  usage:
    "<DraftNotice\n  draft={draft}\n  onContinue={() => restore()}\n  onDiscard={() => remove()}\n/>",
  examples: ["draft-notice-basic", "draft-notice-older-version", "draft-notice-several"],
  exampleTitles: {
    "draft-notice-basic": "An unfinished draft",
    "draft-notice-older-version": "The record has changed since",
    "draft-notice-several": "Several drafts",
  },
  notes: [
    {
      id: "what-the-app-does",
      title: "What your app does",
      text: "It saves no drafts: `useDraft` does that. Pass what you have found as `draft`, restore it in `onContinue` and remove it in `onDiscard`. Throwing away is not asked about. It can be undone in place for `undoMs`, and the time stands still while the pointer or the keyboard's focus is on the notice. If the draft is saved anew during that time, it is kept.",
    },
    {
      id: "whose-draft",
      title: "Whose draft it is",
      text: "The notice shows what it is given and can't know who reads it. On a computer that several people use, put the account and the record into the key of `useDraft`, as in `order-1042-ben`, and call `clearDraft` when somebody signs out. A draft of somebody else that is shown on purpose gets their name in `by`. Give the notice the record's id as `key` when the page goes on to another record.",
    },
  ],
  props: [
    {
      component: "DraftNotice",
      rows: ownProps,
      inherits: {
        text: "The ref and any other attribute go to the region. See",
        label: "the section element",
        href: "https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/section",
      },
    },
  ],
  variants: { axes: { variant: ["inline", "bar"], size: ["sm", "md"] } },
  keyboard: [
    { keys: "Tab", action: "Moves through the buttons." },
    { keys: "Enter or Space", action: "Goes on, compares, throws away or undoes." },
  ],
  accessibility:
    "A region named Unfinished draft, with buttons that name the draft's time. After Throw it away the focus goes to Undo. When the notice goes, the focus goes to the first empty field or to finalFocus. Failures are said once.",
} as const satisfies Item;
