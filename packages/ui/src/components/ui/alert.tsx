import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { type Status, statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";
import {
  quietButtonsOnSolid,
  toneChip,
  toneChipOnSolid,
  toneSurfaces,
} from "../../lib/tone-styles.js";

export interface AlertOwnProps {
  /** The status, which sets the icon, its colour and the role. Default "default". */
  variant?: Status | undefined;
  /** The icon in the status chip. The four statuses show their own; null shows none. */
  icon?: ReactNode | undefined;
  /**
   * How much it stands out: a plain card with a coloured icon, a card tinted in the status's colour,
   * or one filled with it. Default `"card"`.
   */
  appearance?: "card" | "soft" | "solid" | undefined;
  /** The padding, the text and the icon. Default `"md"`. */
  size?: "sm" | "md" | undefined;
}

const chips = { card: statusClasses, soft: toneChip, solid: toneChipOnSolid };

const lookClasses = {
  soft: "",
  // The description's quieter grey is made for a card.
  solid: `[&_[data-slot=alert-description]]:text-inherit ${quietButtonsOnSolid}`,
};

/** What small text needs, in the title and the description too. */
const smallClasses =
  "gap-(--glowyx-alert-gap,--spacing(2.5)) p-(--glowyx-alert-pad,--spacing(3)) text-[0.8125rem] leading-5 [&_[data-slot=alert-title]]:leading-5 [&_[data-slot=alert-content]>[data-side=end]]:-my-1.5";

/**
 * With AlertActions at the end of the line, the last text before them shares its line with them for as
 * long as both have room. Any text above it has a line of its own.
 */
const actionsAtEnd = [
  "[&:has(>[data-side=end])]:flex-row [&:has(>[data-side=end])]:flex-wrap [&:has(>[data-side=end])]:items-center [&:has(>[data-side=end])]:gap-x-4 [&:has(>[data-side=end])]:gap-y-3",
  "[&:has(>[data-side=end])>:not([data-side=end],:has(+[data-side=end]))]:min-w-0 [&:has(>[data-side=end])>:not([data-side=end],:has(+[data-side=end]))]:basis-full [&:has(>[data-side=end])>:not([data-side=end],:has(+[data-side=end]))]:-mb-2",
  "[&>:has(+[data-side=end])]:min-w-0 [&>:has(+[data-side=end])]:grow [&>:has(+[data-side=end])]:basis-32",
  // The buttons reach over the line they stand in, so that it is as high as without them and stays level
  // with the icon. The gap between the rows is what they need where they wrap: the title takes it back.
  "[&>[data-side=end]]:-my-1",
  // Beside bare text, which no class can make grow.
  "[&>[data-side=end]:first-child]:ms-auto",
].join(" ");

export type AlertProps = AlertOwnProps & PartProps<"div">;

/**
 * A message that stands out from the page. An error or a warning has role `alert`, which a screen
 * reader reads at once; the others have `status`, which waits its turn. Pass `role="none"` for a
 * message that is part of the page from the start.
 */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  {
    variant = "default",
    icon,
    appearance = "card",
    size = "md",
    role = variant === "error" || variant === "warning" ? "alert" : "status",
    children,
    ...props
  },
  ref,
) {
  const StatusIcon = variant === "default" ? undefined : statusIcons[variant];
  const mark = icon === undefined && StatusIcon ? <StatusIcon /> : icon;
  const body = (
    <>
      {mark != null && (
        <span
          data-slot="alert-icon"
          aria-hidden="true"
          className={cn(
            statusChip,
            chips[appearance][variant],
            size === "sm" && "size-5 [&>svg]:size-3",
          )}
        >
          {mark}
        </span>
      )}
      <div
        data-slot="alert-content"
        className={cn("wrap-break-word flex min-w-0 flex-1 flex-col gap-1", actionsAtEnd)}
      >
        {children}
      </div>
    </>
  );
  return usePart(
    "div",
    "alert",
    cn(
      holdHiddenInputs,
      // A line is as high as the icon, so that text with no title stands beside its middle.
      "flex min-w-0 items-start gap-(--glowyx-alert-gap,--spacing(3)) rounded-(--glowyx-alert-radius,--theme(--radius-lg)) border-(length:--glowyx-alert-line,var(--glowyx-line,1px)) border-border bg-card p-(--glowyx-alert-pad,--spacing(4)) text-card-foreground text-sm leading-6",
      appearance !== "card" && [toneSurfaces[appearance][variant], lookClasses[appearance]],
      size === "sm" && smallClasses,
    ),
    { ...props, role, children: body },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-variant": variant,
      "data-appearance": appearance === "card" ? undefined : appearance,
      "data-size": size === "md" ? undefined : size,
    },
  );
});

export type AlertTitleProps = PartProps<"div">;

export const AlertTitle = forwardRef<HTMLDivElement, AlertTitleProps>(
  function AlertTitle(props, ref) {
    return usePart(
      "div",
      "alert-title",
      "font-medium leading-6",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type AlertDescriptionProps = PartProps<"div">;

export const AlertDescription = forwardRef<HTMLDivElement, AlertDescriptionProps>(
  function AlertDescription(props, ref) {
    return usePart(
      "div",
      "alert-description",
      "text-muted-foreground leading-5",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
