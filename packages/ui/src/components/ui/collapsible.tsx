"use client";

import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { forwardRef } from "react";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type CollapsibleProps = BaseCollapsible.Root.Props;

/**
 * One section that opens and closes from a trigger. It keeps Base UI's defaults, so closed
 * content unmounts: it often holds form fields, and a hidden-until-found field would still submit.
 */
export const Collapsible = forwardRef<HTMLDivElement, CollapsibleProps>(
  function Collapsible(props, ref) {
    return <BaseCollapsible.Root ref={ref} data-slot="collapsible" {...props} />;
  },
);

export type CollapsibleTriggerProps = BaseCollapsible.Trigger.Props;

/** Has no shape or colour, so `render={<Button … />}` keeps the Button's look. */
export const CollapsibleTrigger = forwardRef<HTMLButtonElement, CollapsibleTriggerProps>(
  function CollapsibleTrigger({ className, ...props }, ref) {
    return (
      <BaseCollapsible.Trigger
        ref={ref}
        data-slot="collapsible-trigger"
        className={mergeClassName(
          [
            "focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring",
            "data-disabled:cursor-not-allowed data-disabled:opacity-50",
          ],
          className,
        )}
        {...props}
      />
    );
  },
);

export type CollapsibleContentProps = BaseCollapsible.Panel.Props;

export const CollapsibleContent = forwardRef<HTMLDivElement, CollapsibleContentProps>(
  function CollapsibleContent({ className, ...props }, ref) {
    return (
      <BaseCollapsible.Panel
        ref={ref}
        data-slot="collapsible-content"
        className={mergeClassName(
          [
            holdHiddenInputs,
            "h-(--collapsible-panel-height) overflow-hidden text-sm wrap-break-word transition-[height] duration-150 ease-out",
            "data-starting-style:h-0 data-ending-style:h-0 motion-reduce:transition-none",
          ],
          className,
        )}
        {...props}
      />
    );
  },
);
