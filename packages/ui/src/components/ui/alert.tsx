import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { type Status, statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";

export interface AlertOwnProps {
  /** The status, which sets the icon, its colour and the role. Default "default". */
  variant?: Status | undefined;
  /** The icon in the status chip. The four statuses show their own; null shows none. */
  icon?: ReactNode | undefined;
}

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
          className={cn(statusChip, statusClasses[variant])}
        >
          {mark}
        </span>
      )}
      <div data-slot="alert-content" className="wrap-break-word flex min-w-0 flex-1 flex-col gap-1">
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
      "flex min-w-0 items-start gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground text-sm leading-6",
    ),
    { ...props, role, children: body },
    ref as ForwardedRef<HTMLElement>,
    { "data-variant": variant },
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
