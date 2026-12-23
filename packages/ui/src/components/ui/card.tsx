import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";

export type CardProps = PartProps<"div">;

/** A surface that holds related content. Its parts bring the space inside it. */
export const Card = forwardRef<HTMLElement, CardProps>(function Card(props, ref) {
  return usePart(
    "div",
    "card",
    cn(
      holdHiddenInputs,
      "flex flex-col gap-5 rounded-xl border border-border bg-card py-6 text-card-foreground shadow-foreground/6 shadow-xs",
    ),
    props,
    ref,
  );
});

export type CardHeaderProps = PartProps<"div">;

/** Holds the title and description; puts a `CardAction` at the end of the line. */
export const CardHeader = forwardRef<HTMLElement, CardHeaderProps>(function CardHeader(props, ref) {
  return usePart(
    "div",
    "card-header",
    "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1.5 px-6 [&>:not([data-slot=card-action])]:col-start-1",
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
    "wrap-break-word font-semibold text-lg leading-snug tracking-tight",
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
    return usePart("div", "card-content", "wrap-break-word px-6", props, ref);
  },
);

export type CardFooterProps = PartProps<"div">;

/** A row for the card's buttons, at its foot. Buttons that don't fit go to a second line. */
export const CardFooter = forwardRef<HTMLElement, CardFooterProps>(function CardFooter(props, ref) {
  return usePart("div", "card-footer", "flex flex-wrap items-center gap-3 px-6", props, ref);
});
