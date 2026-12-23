"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type Status, statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";

export interface AlertOwnProps {
  /** Default "default". */
  variant?: Status;
  /** The icon in the status chip. The four statuses show their own; null shows none. */
  icon?: ReactNode;
}

export type AlertProps = AlertOwnProps & Omit<useRender.ComponentProps<"div">, "ref">;

export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { variant = "default", icon, render, className, children, ...props },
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
      <div data-slot="alert-content" className="flex min-w-0 flex-1 flex-col gap-1">
        {children}
      </div>
    </>
  );
  const own: Record<string, unknown> = {
    "data-slot": "alert",
    "data-variant": variant,
    role: "alert",
    className: cn(
      "flex items-start gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground text-sm",
      className,
    ),
  };
  return useRender({
    defaultTagName: "div",
    render,
    ref: ref as ForwardedRef<HTMLElement>,
    props: { ...mergeProps<"div">(own, props), children: body },
  });
});

export type AlertTitleProps = Omit<useRender.ComponentProps<"div">, "ref">;

export const AlertTitle = forwardRef<HTMLDivElement, AlertTitleProps>(function AlertTitle(
  { render, className, ...props },
  ref,
) {
  const own: Record<string, unknown> = {
    "data-slot": "alert-title",
    className: cn("wrap-break-word font-medium leading-6", className),
  };
  return useRender({
    defaultTagName: "div",
    render,
    ref: ref as ForwardedRef<HTMLElement>,
    props: mergeProps<"div">(own, props),
  });
});

export type AlertDescriptionProps = Omit<useRender.ComponentProps<"div">, "ref">;

export const AlertDescription = forwardRef<HTMLDivElement, AlertDescriptionProps>(
  function AlertDescription({ render, className, ...props }, ref) {
    const own: Record<string, unknown> = {
      "data-slot": "alert-description",
      className: cn("wrap-break-word text-muted-foreground", className),
    };
    return useRender({
      defaultTagName: "div",
      render,
      ref: ref as ForwardedRef<HTMLElement>,
      props: mergeProps<"div">(own, props),
    });
  },
);
