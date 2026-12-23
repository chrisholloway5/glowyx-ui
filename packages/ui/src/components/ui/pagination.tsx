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

export const PaginationList = forwardRef<HTMLElement, PaginationListProps>(
  function PaginationList(props, ref) {
    return usePart(
      "ul",
      "pagination-list",
      "flex list-none flex-wrap items-center justify-center gap-1",
      props,
      ref,
    );
  },
);

export type PaginationItemProps = PartProps<"li">;

export const PaginationItem = forwardRef<HTMLElement, PaginationItemProps>(
  function PaginationItem(props, ref) {
    return usePart("li", "pagination-item", "", props, ref);
  },
);

/** What a link that is out of use carries: no href, and a name that says it is unavailable. */
const outOfUse = { role: "link", "aria-disabled": "true", "data-disabled": "" };

export interface PaginationLinkOwnProps {
  /** Marks the current page: aria-current="page", in the outline style. */
  current?: boolean | undefined;
  /**
   * Dims the link and takes it out of use: no href, role="link", aria-disabled="true" and
   * data-disabled. On a part rendered as a button, put disabled on the button instead.
   */
  disabled?: boolean | undefined;
}
export type PaginationLinkProps = PaginationLinkOwnProps & PartProps<"a">;

/** A link to one page. Pass `render` to use your router's link, or a button. */
export const PaginationLink = forwardRef<HTMLElement, PaginationLinkProps>(function PaginationLink(
  { current, disabled, href, ...props },
  ref,
) {
  return usePart(
    "a",
    "pagination-link",
    cn(
      buttonVariants({ variant: current ? "outline" : "ghost" }),
      "h-9 min-w-9 px-2.5 tabular-nums sm:h-10 sm:min-w-10 sm:px-3 disabled:cursor-not-allowed disabled:opacity-50",
    ),
    props,
    ref,
    {
      ...(disabled ? outOfUse : { href }),
      ...(current ? { "aria-current": "page" } : {}),
    },
  );
});

export interface PaginationStepOwnProps {
  /** Accessible name, and the text shown from the sm breakpoint up. Default "Previous", or "Next". */
  label?: string | undefined;
  /** As on PaginationLink. */
  disabled?: boolean | undefined;
}
export type PaginationPreviousProps = PaginationStepOwnProps & PartProps<"a">;

const stepClasses = cn(
  buttonVariants({ variant: "ghost" }),
  // relative holds the name while it is hidden, or it would escape a scrolling container.
  "relative h-9 min-w-9 gap-1 px-2.5 sm:h-10 disabled:cursor-not-allowed disabled:opacity-50",
);

/** The link to the page before. Below the sm breakpoint only its arrow shows; the name stays. */
export const PaginationPrevious = forwardRef<HTMLElement, PaginationPreviousProps>(
  function PaginationPrevious({ label = "Previous", disabled, href, ...props }, ref) {
    return usePart(
      "a",
      "pagination-previous",
      stepClasses,
      {
        ...props,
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
      disabled ? outOfUse : { href },
    );
  },
);

export type PaginationNextProps = PaginationStepOwnProps & PartProps<"a">;

/** The link to the page after. Below the sm breakpoint only its arrow shows; the name stays. */
export const PaginationNext = forwardRef<HTMLElement, PaginationNextProps>(function PaginationNext(
  { label = "Next", disabled, href, ...props },
  ref,
) {
  return usePart(
    "a",
    "pagination-next",
    stepClasses,
    {
      ...props,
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
    disabled ? outOfUse : { href },
  );
});

export interface PaginationEllipsisOwnProps {
  /** Accessible name of the pages it stands for. Default "More pages". */
  label?: string | undefined;
}
export type PaginationEllipsisProps = PaginationEllipsisOwnProps & PartProps<"span">;

export const PaginationEllipsis = forwardRef<HTMLElement, PaginationEllipsisProps>(
  function PaginationEllipsis({ label = "More pages", ...props }, ref) {
    return usePart(
      "span",
      "pagination-ellipsis",
      // relative holds the hidden label, or it would escape a scrolling container.
      "relative flex size-9 items-center justify-center text-muted-foreground sm:size-10 [&>svg]:size-4",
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
