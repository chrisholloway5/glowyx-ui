import { cn } from "cn";
import { ChevronRightIcon, EllipsisIcon } from "lucide-react";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export interface BreadcrumbsOwnProps {
  /** Accessible name of the navigation landmark. Default "Breadcrumbs". */
  label?: string | undefined;
}
export type BreadcrumbsProps = BreadcrumbsOwnProps & PartProps<"nav">;

/** The navigation landmark that holds a `BreadcrumbsList`. */
export const Breadcrumbs = forwardRef<HTMLElement, BreadcrumbsProps>(function Breadcrumbs(
  { label = "Breadcrumbs", ...props },
  ref,
) {
  return usePart("nav", "breadcrumbs", "", props, ref, { "aria-label": label });
});

export interface BreadcrumbsListOwnProps {
  /** The size of the text: `"sm"` is 12px, `"md"` 14px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
}
export type BreadcrumbsListProps = BreadcrumbsListOwnProps & PartProps<"ol">;

/** The trail. Put a `BreadcrumbsSeparator` between its `BreadcrumbsItem`s. */
export const BreadcrumbsList = forwardRef<HTMLElement, BreadcrumbsListProps>(
  function BreadcrumbsList({ size = "md", ...props }, ref) {
    return usePart(
      "ol",
      "breadcrumbs-list",
      cn(
        "flex list-none flex-wrap items-center gap-(--glowyx-breadcrumbs-gap,--spacing(1.5)) wrap-break-word text-muted-foreground text-(length:--glowyx-breadcrumbs-text,--theme(--text-sm))/[var(--tw-leading,--theme(--text-sm--line-height))]",
        size === "sm" &&
          "gap-(--glowyx-breadcrumbs-gap,--spacing(1)) text-(length:--glowyx-breadcrumbs-text,--theme(--text-xs))/[var(--tw-leading,--theme(--text-xs--line-height))] [&_[data-slot=breadcrumbs-item]]:gap-(--glowyx-breadcrumbs-gap,--spacing(1)) [&_[data-slot=breadcrumbs-separator]>svg]:size-3",
      ),
      props,
      ref,
      { "data-size": size },
    );
  },
);

export type BreadcrumbsItemProps = PartProps<"li">;

/** One place in the trail: it holds a link, the current page or a `BreadcrumbsEllipsis`. */
export const BreadcrumbsItem = forwardRef<HTMLElement, BreadcrumbsItemProps>(
  function BreadcrumbsItem(props, ref) {
    return usePart(
      "li",
      "breadcrumbs-item",
      "inline-flex min-w-0 items-center gap-(--glowyx-breadcrumbs-gap,--spacing(1.5))",
      props,
      ref,
    );
  },
);

export type BreadcrumbsLinkProps = PartProps<"a">;

/** A link to an earlier page. Pass `render` to use your router's link. */
export const BreadcrumbsLink = forwardRef<HTMLElement, BreadcrumbsLinkProps>(
  function BreadcrumbsLink(props, ref) {
    return usePart(
      "a",
      "breadcrumbs-link",
      // The first class holds hidden text, which would otherwise escape a scrolling container.
      "[:where(&:has(.sr-only))]:relative min-w-0 cursor-(--glowyx-cursor-action,pointer) rounded-sm focus-visible:outline-hidden transition-[color,box-shadow] duration-150 hover:text-foreground focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none",
      props,
      ref,
    );
  },
);

export type BreadcrumbsPageProps = PartProps<"span">;

/** The current page: text, not a link. */
export const BreadcrumbsPage = forwardRef<HTMLElement, BreadcrumbsPageProps>(
  function BreadcrumbsPage(props, ref) {
    return usePart("span", "breadcrumbs-page", "min-w-0 text-foreground", props, ref, {
      "aria-current": "page",
    });
  },
);

export interface BreadcrumbsSeparatorOwnProps {
  /** The mark between two items. Default `"arrow"`. Children take its place. */
  variant?: "arrow" | "slash" | "dot" | undefined;
}
export type BreadcrumbsSeparatorProps = BreadcrumbsSeparatorOwnProps & PartProps<"li">;

const separators = {
  arrow: <ChevronRightIcon />,
  slash: "/",
  // Drawn as text, so that forced colours and paper keep it.
  dot: "\u00b7",
};

/** The mark between two items, hidden from screen readers. Pass children to replace it. */
export const BreadcrumbsSeparator = forwardRef<HTMLElement, BreadcrumbsSeparatorProps>(
  function BreadcrumbsSeparator({ variant = "arrow", children, ...props }, ref) {
    return usePart(
      "li",
      "breadcrumbs-separator",
      cn(
        "flex items-center [&>svg]:size-3.5 rtl:[&>svg]:rotate-180",
        variant === "slash" && "px-0.5 opacity-60 forced-colors:opacity-100",
        variant === "dot" && "px-0.5 font-bold opacity-60 forced-colors:opacity-100",
      ),
      { ...props, children: children ?? separators[variant] },
      ref,
      { role: "presentation", "aria-hidden": "true", "data-variant": variant },
    );
  },
);

export interface BreadcrumbsEllipsisOwnProps {
  /** Accessible name of the pages it stands for. Default "More pages". */
  label?: string | undefined;
}
export type BreadcrumbsEllipsisProps = BreadcrumbsEllipsisOwnProps &
  Omit<PartProps<"span">, "children">;

/** Stands for the pages left out of the trail. It is not a link; `label` names it. */
export const BreadcrumbsEllipsis = forwardRef<HTMLElement, BreadcrumbsEllipsisProps>(
  function BreadcrumbsEllipsis({ label = "More pages", ...props }, ref) {
    return usePart(
      "span",
      "breadcrumbs-ellipsis",
      // relative holds the hidden label, or it would escape a scrolling container.
      "relative flex size-5 items-center justify-center [&>svg]:size-4",
      {
        ...props,
        children: (
          <>
            <EllipsisIcon aria-hidden="true" />
            <span data-slot="breadcrumbs-ellipsis-label" className="sr-only">
              {label}
            </span>
          </>
        ),
      },
      ref,
    );
  },
);
