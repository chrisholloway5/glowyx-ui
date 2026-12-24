import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { cardClasses } from "../../lib/card-classes.js";

export type CardProps = PartProps<"div">;

/** A surface that holds related content. Its parts bring the space inside it. */
export const Card = forwardRef<HTMLElement, CardProps>(function Card(props, ref) {
  return usePart("div", "card", cardClasses, props, ref);
});

export type CardHeaderProps = PartProps<"div">;

/** Holds the title and description; puts a `CardAction` at the end of the line. */
export const CardHeader = forwardRef<HTMLElement, CardHeaderProps>(function CardHeader(props, ref) {
  return usePart(
    "div",
    "card-header",
    "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1.5 px-(--glowyx-card-pad,var(--glowyx-pad-card,--spacing(6))) [&>:not([data-slot=card-action])]:col-start-1",
    props,
    ref,
  );
});

export type CardTitleProps = PartProps<"div">;

/** A `div` by default; pass `render={<h2 />}` (or any level) to fit the page's outline. */
export const CardTitle = forwardRef<HTMLElement, CardTitleProps>(function CardTitle(props, ref) {
  return usePart(
    "div",
    "card-title",
    "wrap-break-word font-(number:--glowyx-card-title-weight,--theme(--font-weight-semibold)) text-(length:--glowyx-card-title-text,--theme(--text-lg)) leading-snug tracking-tight",
    props,
    ref,
  );
});

export type CardDescriptionProps = PartProps<"div">;

export const CardDescription = forwardRef<HTMLElement, CardDescriptionProps>(
  function CardDescription(props, ref) {
    return usePart(
      "div",
      "card-description",
      "wrap-break-word text-muted-foreground text-sm",
      props,
      ref,
    );
  },
);

export type CardActionProps = PartProps<"div">;

/** A button, menu or badge at the end of the header, beside the title. Goes inside `CardHeader`. */
export const CardAction = forwardRef<HTMLElement, CardActionProps>(function CardAction(props, ref) {
  return usePart("div", "card-action", "col-start-2 row-span-2 row-start-1 self-start", props, ref);
});

export type CardContentProps = PartProps<"div">;

export const CardContent = forwardRef<HTMLElement, CardContentProps>(
  function CardContent(props, ref) {
    return usePart(
      "div",
      "card-content",
      "wrap-break-word px-(--glowyx-card-pad,var(--glowyx-pad-card,--spacing(6)))",
      props,
      ref,
    );
  },
);

export type CardFooterProps = PartProps<"div">;

/**
 * A row at the card's foot. Buttons and links that don't fit go to a second line. With anything else
 * among them, such as a field or a text, the row stays on one line; `flex-wrap` changes that.
 */
export const CardFooter = forwardRef<HTMLElement, CardFooterProps>(function CardFooter(props, ref) {
  return usePart(
    "div",
    "card-footer",
    cn(
      "flex items-center gap-3 px-(--glowyx-card-pad,var(--glowyx-pad-card,--spacing(6)))",
      // A wrapping row never shrinks a field or a text to fit: it moves the button below it. A
      // combobox is Select's trigger, which is a field. The last two are Base UI's, beside the
      // trigger of what is open. Not by their style: see holdHiddenInputs.
      "[:where(&:not(:has(>:not(a,button:not([role=combobox]),[data-base-ui-focus-guard],span[aria-owns]))))]:flex-wrap",
    ),
    props,
    ref,
  );
});
