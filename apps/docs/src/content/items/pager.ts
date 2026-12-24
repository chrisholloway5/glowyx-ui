import type { PagerOwnProps, PagerSizeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pagerProps: PropDocs<PagerOwnProps> = {
  total: {
    type: "number",
    description:
      "How many entries there are on all pages. Leave it out while nobody knows, and say hasNext.",
  },
  page: { type: "number", description: "The current page, counted from 1, when you control it." },
  defaultPage: { type: "number", default: "1", description: "The page it starts on otherwise." },
  onPageChange: {
    type: "(page: number, details) => void",
    description:
      'Called with the new page. details.reason is "press", "jump", "page-size" or "gone", and details.event is what the person did.',
  },
  pageSize: {
    type: "number",
    description: "How many entries a page holds, when you control it.",
  },
  defaultPageSize: {
    type: "number",
    default: "20",
    description: "The page size it starts with otherwise.",
  },
  onPageSizeChange: {
    type: "(pageSize: number) => void",
    description: "Called when somebody picks another size in PagerSize.",
  },
  pageCount: {
    type: "number",
    description: "How many pages there are, when you know that and not the total.",
  },
  hasNext: {
    type: "boolean",
    default: "true",
    description:
      "Whether there is a next page, for a list without a total. While the page after is loading, Next waits: nobody knows yet what follows it.",
  },
  variant: {
    type: '"numbers" | "compact" | "simple"',
    default: '"numbers"',
    description:
      'A button for each page, "3 of 12" between two arrows, or only Previous and Next. Where the Pager is narrower than 40rem, numbers become compact by themselves.',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Buttons of 32, 40 or 44px. Under a finger they are 44px.",
  },
  siblings: {
    type: "number",
    default: "1",
    description: "How many numbers stand on each side of the current one.",
  },
  hrefFor: {
    type: "(page: number) => string",
    description:
      "The address of a page. It turns the buttons into links. PagerJump and PagerSize have none: take people there in onPageChange.",
  },
  renderLink: {
    type: "({ href, page }) => ReactElement",
    description: "Draws those links with your router's own.",
  },
  hideSingle: {
    type: "boolean",
    default: "false",
    description:
      "Leaves the buttons out while there is one page or none. What stands inside the Pager stays.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "The page is on its way. The pressed one stays marked, and can be changed again.",
  },
  disabled: { type: "boolean", default: "false", description: "Puts all of it out of use." },
  label: {
    type: "string",
    default: '"Pagination"',
    description: "Accessible name of the navigation landmark.",
  },
  labels: {
    type: "Partial<PagerLabels>",
    description:
      'The words it writes, for another language: previous, next, page ("Page 3"), position ("3 of 12"), announcement ("Page 3 of 12"), more ("More pages"), range ("21 to 40 of 312"), empty ("0 results"), pageSize ("Rows per page"), jump ("Go to page") and jumpButton ("Go"). Those with numbers are functions, which get them as text.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers.",
  },
  children: {
    type: "ReactNode",
    description:
      "PagerRange, PagerSize, PagerJump or anything of yours. They stand before the buttons, or above them in a narrow place.",
  },
};

const pagerSizeProps: PropDocs<PagerSizeOwnProps> = {
  options: {
    type: "readonly number[]",
    default: "[10, 20, 50, 100]",
    description: "The sizes to choose from. The present one is always among them.",
  },
  value: {
    type: "number",
    default: "the Pager's pageSize",
    description: "The size that is chosen.",
  },
  onValueChange: {
    type: "(value: number) => void",
    description: "Called with the new size, beside the Pager's onPageSizeChange.",
  },
};

export default {
  kind: "component",
  id: "pager",
  title: "Pager",
  description: "Pages through a list from numbers alone: buttons, range, page size, phone form.",
  category: "navigation",
  keywords: [
    "table pagination",
    "page size",
    "rows per page",
    "next and previous",
    "page numbers",
    "cursor pagination",
  ],
  imports: ["Pager", "PagerRange", "PagerSize"],
  usage:
    "export function Results() {\n  return (\n    <Pager total={312} defaultPage={2}>\n      <PagerRange />\n      <PagerSize />\n    </Pager>\n  );\n}",
  examples: [
    "pager-basic",
    "pager-table-footer",
    "pager-links",
    "pager-unknown-end",
    "pager-phone",
  ],
  exampleTitles: { "pager-links": "Links and a jump", "pager-phone": "In a narrow card" },
  notes: [
    {
      id: "which-one",
      title: "Pager or Pagination",
      text: "Pager works the row out by itself. Take the parts of Pagination to put a row together by hand, or to draw it in a server component: `hrefFor` and `onPageChange` are functions, which a server component can't hand on.",
    },
    {
      id: "page-size",
      title: "Another page size",
      text: "The first entry on the page stays in view: from page 5 with 20 rows, people get to page 2 with 50, not to page 1. Both calls come at the same time, `onPageSizeChange` first.",
    },
    {
      id: "gone",
      title: "When the last page goes",
      text: 'When entries are deleted and the page no longer exists, the last one is shown and `onPageChange` is called once, with the reason `"gone"`. Not while `loading` is on, and not for a `total` of 0, which is what many apps pass before the first answer.',
    },
    {
      id: "width",
      title: "Its width",
      text: "The Pager is as wide as the place it stands in, and that width decides between numbers and the short form. In a flex row, give it `flex-1`.",
    },
  ],
  props: [
    { component: "Pager", rows: pagerProps, inherits: renderNote("nav") },
    { component: "PagerSize", rows: pagerSizeProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      variant: ["numbers", "compact", "simple"],
      size: ["sm", "md", "lg"],
      state: ["default", "loading", "disabled"],
    },
    except: [
      {
        when: { variant: ["simple"], state: ["loading"] },
        why: "The mark stands under the arrow that was pressed.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves between the buttons and what stands before them." },
    { keys: "Enter or Space", action: "Goes to the page. Links take Enter." },
    { keys: "Enter in PagerJump", action: "Goes to the page with that number." },
  ],
  accessibility:
    'It is a navigation landmark named "Pagination". Give each a label of its own when a page has two. Its buttons are named "Page 3", and the current one has aria-current. After a change screen readers say "Page 3 of 12", once the list is there, and the focus stays on the pressed button. An arrow without a page to go to can still be focused, so the focus isn\'t lost on the last page. The row keeps its width, so the arrows stay under the pointer.',
  motion:
    "While loading, the line under the pressed page pulses. With reduced motion it stands still.",
  size: {
    limit: 4000,
    why: "It is four parts, and most of it is what holds between them: a list that is still loading, one without a total, and a page that is gone.",
  },
} as const satisfies Item;
