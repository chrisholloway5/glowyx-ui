import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon, EllipsisIcon } from "lucide-react";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";

export interface PaginationOwnProps {
  /** Accessible name of the navigation landmark. Default "Pagination". */
  label?: string | undefined;
}
export type PaginationProps = PaginationOwnProps & PartProps<"nav">;

/** The navigation landmark that holds a `PaginationList`. */
export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  { label = "Pagination", ...props },
  ref,
) {
  return usePart("nav", "pagination", "flex w-full justify-center", props, ref, {
    "aria-label": label,
  });
});

export type PaginationListProps = PartProps<"ul">;

/** The row of links. Its children are `PaginationItem`s. */
export const PaginationList = forwardRef<HTMLElement, PaginationListProps>(
  function PaginationList(props, ref) {
    return usePart(
      "ul",
      "pagination-list",
      "flex list-none flex-wrap items-center justify-center gap-(--glowyx-pagination-gap,--spacing(1))",
      props,
      ref,
    );
  },
);

export type PaginationItemProps = PartProps<"li">;

/** One place in the row: it holds one link or a `PaginationEllipsis`. */
export const PaginationItem = forwardRef<HTMLElement, PaginationItemProps>(
  function PaginationItem(props, ref) {
    return usePart("li", "pagination-item", "", props, ref);
  },
);

/**
 * What a link that is out of use carries: no href, and a name that says it is unavailable. The
 * tabIndex adds no Tab stop. It holds the focus when the link's own press puts it out of use.
 */
const outOfUse = { role: "link", tabIndex: -1, "aria-disabled": "true", "data-disabled": "" };

/**
 * What PaginationLink, PaginationPrevious and PaginationNext share: the caller's props, and what
 * `disabled` makes of the link. Out of use, it is always our own <a>: a router's link in `render`
 * would bring its href along, and `onClick` would still run.
 */
function linkParts({
  disabled,
  href,
  ...props
}: PartProps<"a"> & { disabled?: boolean | undefined }): {
  props: PartProps<"a">;
  own: Record<string, unknown>;
} {
  // Without an href from the caller, none goes to the link in `render`: it would wipe out its own.
  if (!disabled) return { props, own: href === undefined ? {} : { href } };
  return { props: { ...props, render: undefined, onClick: undefined }, own: outOfUse };
}

/**
 * The current page in forced colours, which leave it nothing but a border otherwise: a selection.
 * What is inside takes its colours. Out of use it is grey. Those classes name the same states as
 * buttonVariants does, `not-aria-busy` included, so that they take the place of Button's own grey.
 */
const radius =
  "rounded-(--glowyx-pagination-radius,var(--glowyx-button-radius,var(--glowyx-radius-control,calc(var(--radius)*4))))";

const currentClasses = [
  "forced-color-adjust-none forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:hover:bg-[Highlight]",
  "forced-colors:**:border-current! forced-colors:**:bg-transparent! forced-colors:**:text-inherit!",
  "forced-colors:focus-visible:[box-shadow:none] forced-colors:focus-visible:outline-[CanvasText]",
  "forced-colors:disabled:not-aria-busy:bg-[GrayText] forced-colors:disabled:not-aria-busy:text-[Canvas]",
  "forced-colors:data-disabled:not-aria-busy:bg-[GrayText] forced-colors:data-disabled:not-aria-busy:text-[Canvas]",
];

export interface PaginationLinkOwnProps {
  /** Marks the current page: aria-current="page", in the outline style. */
  current?: boolean | undefined;
  /**
   * Dims the link and takes it out of use: a plain <a> with no href, role="link",
   * aria-disabled="true" and data-disabled. It ignores `render` and `onClick`, so a router's link
   * can't navigate. On a part rendered as a button, put disabled on the button instead.
   */
  disabled?: boolean | undefined;
}
export type PaginationLinkProps = PaginationLinkOwnProps & PartProps<"a">;

/**
 * A link to one page. Pass `render` to use your router's link, or a button. The page number goes
 * between the tags of PaginationLink itself, so that it stays when the link is disabled.
 */
export const PaginationLink = forwardRef<HTMLElement, PaginationLinkProps>(function PaginationLink(
  { current, ...props },
  ref,
) {
  const link = linkParts(props);
  return usePart(
    "a",
    "pagination-link",
    cn(
      buttonVariants({ variant: current ? "outline" : "ghost" }),
      radius,
      "h-(--glowyx-pagination-size,var(--glowyx-control-md,--spacing(9))) min-w-(--glowyx-pagination-size,var(--glowyx-control-md,--spacing(9))) px-2.5 tabular-nums sm:h-(--glowyx-pagination-size,var(--glowyx-control-md,--spacing(10))) sm:min-w-(--glowyx-pagination-size,var(--glowyx-control-md,--spacing(10))) sm:px-3",
      current && currentClasses,
    ),
    link.props,
    ref,
    { ...link.own, ...(current ? { "aria-current": "page" } : {}) },
  );
});

export interface PaginationStepOwnProps {
  /** Accessible name, and the text shown from the sm breakpoint up. Default "Previous", or "Next". */
  label?: string | undefined;
  /**
   * Dims the link and takes it out of use, as on PaginationLink: a plain <a> with no href that
   * ignores `render` and `onClick`.
   */
  disabled?: boolean | undefined;
}
export type PaginationPreviousProps = PaginationStepOwnProps & Omit<PartProps<"a">, "children">;

const stepClasses = cn(
  buttonVariants({ variant: "ghost" }),
  radius,
  "h-(--glowyx-pagination-size,var(--glowyx-control-md,--spacing(9))) min-w-(--glowyx-pagination-size,var(--glowyx-control-md,--spacing(9))) gap-1 px-2.5 sm:h-(--glowyx-pagination-size,var(--glowyx-control-md,--spacing(10)))",
);

/**
 * The link to the page before. Below the sm breakpoint only its arrow shows; the name stays. Pass
 * `render` to use your router's link, or a button. The text comes from `label`: text, an aria-label
 * or classes on the link in `render` are lost when it is disabled.
 */
export const PaginationPrevious = forwardRef<HTMLElement, PaginationPreviousProps>(
  function PaginationPrevious({ label = "Previous", ...props }, ref) {
    const link = linkParts(props);
    return usePart(
      "a",
      "pagination-previous",
      stepClasses,
      {
        ...link.props,
        children: (
          <>
            <ChevronLeftIcon
              aria-hidden="true"
              data-slot="pagination-previous-icon"
              className="rtl:rotate-180"
            />
            <span data-slot="pagination-previous-label" className="sr-only sm:not-sr-only">
              {label}
            </span>
          </>
        ),
      },
      ref,
      link.own,
    );
  },
);

export type PaginationNextProps = PaginationStepOwnProps & Omit<PartProps<"a">, "children">;

/**
 * The link to the page after. Below the sm breakpoint only its arrow shows; the name stays. Pass
 * `render` to use your router's link, or a button. The text comes from `label`: text, an aria-label
 * or classes on the link in `render` are lost when it is disabled.
 */
export const PaginationNext = forwardRef<HTMLElement, PaginationNextProps>(function PaginationNext(
  { label = "Next", ...props },
  ref,
) {
  const link = linkParts(props);
  return usePart(
    "a",
    "pagination-next",
    stepClasses,
    {
      ...link.props,
      children: (
        <>
          <span data-slot="pagination-next-label" className="sr-only sm:not-sr-only">
            {label}
          </span>
          <ChevronRightIcon
            aria-hidden="true"
            data-slot="pagination-next-icon"
            className="rtl:rotate-180"
          />
        </>
      ),
    },
    ref,
    link.own,
  );
});

export interface PaginationEllipsisOwnProps {
  /** Accessible name of the pages it stands for. Default "More pages". */
  label?: string | undefined;
}
export type PaginationEllipsisProps = PaginationEllipsisOwnProps &
  Omit<PartProps<"span">, "children">;

/** Stands for the pages left out of the row. It is not a link; `label` names it. */
export const PaginationEllipsis = forwardRef<HTMLElement, PaginationEllipsisProps>(
  function PaginationEllipsis({ label = "More pages", ...props }, ref) {
    return usePart(
      "span",
      "pagination-ellipsis",
      // relative holds the hidden label, or it would escape a scrolling container.
      "relative flex size-(--glowyx-pagination-size,var(--glowyx-control-md,--spacing(9))) items-center justify-center text-muted-foreground sm:size-(--glowyx-pagination-size,var(--glowyx-control-md,--spacing(10))) [&>svg]:size-4",
      {
        ...props,
        children: (
          <>
            <EllipsisIcon aria-hidden="true" />
            <span data-slot="pagination-ellipsis-label" className="sr-only">
              {label}
            </span>
          </>
        ),
      },
      ref,
    );
  },
);
