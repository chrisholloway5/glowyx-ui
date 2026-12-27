import type {
  PaginationEllipsisOwnProps,
  PaginationLinkOwnProps,
  PaginationOwnProps,
  PaginationRangeOptions,
  PaginationStepOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const paginationOwnProps: PropDocs<PaginationOwnProps> = {
  label: {
    type: "string",
    default: '"Pagination"',
    description: "Accessible name of the navigation landmark.",
  },
};

const paginationLinkProps: PropDocs<PaginationLinkOwnProps> = {
  current: {
    type: "boolean",
    description: 'Marks the current page: aria-current="page", in the outline style.',
  },
  disabled: {
    type: "boolean",
    description:
      'Dims the link and takes it out of use: a plain <a> with no href, role="link", aria-disabled="true" and data-disabled. It ignores render and onClick, so your router\'s link can\'t navigate; put the page number, an aria-label and classes on PaginationLink itself, not on what you render. On a part rendered as a button, put disabled on the button instead.',
  },
};

const paginationStepProps: PropDocs<PaginationStepOwnProps> = {
  label: {
    type: "string",
    default: '"Previous" or "Next"',
    description: "Accessible name, and the text shown from the sm breakpoint up.",
  },
  disabled: {
    type: "boolean",
    description:
      "Dims the link and takes it out of use, as on PaginationLink: a plain <a> with no href that ignores render and onClick. The text comes from label: text, an aria-label or classes on what you render are lost when it is disabled. On a part rendered as a button, put disabled on the button instead.",
  },
};

const paginationEllipsisOwnProps: PropDocs<PaginationEllipsisOwnProps> = {
  label: {
    type: "string",
    default: '"More pages"',
    description: "Accessible name of the pages it stands for.",
  },
};

const paginationRangeProps: PropDocs<PaginationRangeOptions> = {
  page: { type: "number", description: "The current page, counting from 1." },
  pageCount: { type: "number", description: "How many pages there are." },
  siblings: {
    type: "number",
    default: "1",
    description: "How many pages to show on each side of the current one.",
  },
};

export default {
  kind: "component",
  id: "pagination",
  title: "Pagination",
  description: "Links to the pages of a long list, with the current page marked.",
  category: "navigation",
  keywords: ["pager", "page numbers", "next page", "previous page", "paging"],
  imports: [
    "Pagination",
    "PaginationEllipsis",
    "PaginationItem",
    "PaginationLink",
    "PaginationList",
    "PaginationNext",
    "PaginationPrevious",
    "paginationRange",
  ],
  usage:
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the usage is source code to show
    'export function ResultsPages({ page }: { page: number }) {\n  const range = paginationRange({ page, pageCount: 12 });\n\n  return (\n    <Pagination>\n      <PaginationList>\n        <PaginationItem>\n          <PaginationPrevious href={`?page=${page - 1}`} disabled={page === 1} />\n        </PaginationItem>\n        {range.map((item, index) =>\n          item === "ellipsis" ? (\n            <PaginationItem key={`gap-after-${range[index - 1]}`}>\n              <PaginationEllipsis />\n            </PaginationItem>\n          ) : (\n            <PaginationItem key={item}>\n              <PaginationLink href={`?page=${item}`} current={item === page}>\n                {item}\n              </PaginationLink>\n            </PaginationItem>\n          ),\n        )}\n        <PaginationItem>\n          <PaginationNext href={`?page=${page + 1}`} disabled={page === 12} />\n        </PaginationItem>\n      </PaginationList>\n    </Pagination>\n  );\n}',
  // Its file doesn't import the helper, and people work out the pages with it.
  needs: ["pagination-range"],
  examples: ["pagination-basic"],
  props: [
    { component: "Pagination", rows: paginationOwnProps, inherits: partsNote },
    { component: "PaginationLink", rows: paginationLinkProps },
    { component: "PaginationPrevious and PaginationNext", rows: paginationStepProps },
    { component: "PaginationEllipsis", rows: paginationEllipsisOwnProps },
    { component: "paginationRange()", rows: paginationRangeProps },
  ],
  variants: { axes: { page: ["first", "middle", "last"], pages: [5, 20] } },
  keyboard: [{ keys: "Tab", action: "Moves between the page links." }],
  accessibility:
    'Pagination is a navigation landmark named "Pagination" (set label to rename it). Mark the current page with current, which sets aria-current="page". On small screens Previous and Next show only their arrows and keep their names. A disabled link is announced as unavailable, is left out of the Tab order and does nothing when clicked, whatever you pass to render. If you change the page without a reload, a Next with a plain href keeps the focus when the last page disables it. A router\'s link in render is replaced and loses it, so move the focus yourself, for example to the heading of the results. paginationRange keeps the number of entries steady, so the control doesn\'t change width from page to page.',
  motion: "Colours change over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-pagination-size",
      default: "var(--glowyx-control-md, 2.5rem)",
      description:
        "The height and least width of a page's number; 2.25rem on a phone while it isn't set.",
      part: "pagination-link",
    },
    {
      name: "--glowyx-pagination-gap",
      default: "0.25rem",
      description: "Between the numbers.",
      part: "pagination-list",
    },
    {
      name: "--glowyx-pagination-radius",
      type: "radius",
      default: "var(--glowyx-button-radius, var(--glowyx-radius-control, calc(var(--radius) * 4)))",
      description: "The corner.",
      part: ["pagination-previous", "pagination-link", "pagination-next"],
    },
  ],
} as const satisfies Item;
