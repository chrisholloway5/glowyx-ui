"use client";

import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { forwardRef } from "react";
import { useRevealInvalid } from "../../hooks/use-reveal-invalid.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { sideRoom } from "../../lib/side-room.js";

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
            "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
          ],
          className,
        )}
        {...props}
      />
    );
  },
);

export type CollapsibleContentProps = BaseCollapsible.Panel.Props;

/**
 * What the section shows while it is open. Its children sit in one element of ours, so classes that
 * lay them out, such as `flex` and `gap-2`, go on an element of your own inside it. Kept in the page
 * while closed, it opens when its form is sent and the form's first invalid field is in here.
 */
export const CollapsibleContent = forwardRef<HTMLDivElement, CollapsibleContentProps>(
  function CollapsibleContent({ className, children, ...props }, ref) {
    const body = useRevealInvalid<HTMLDivElement>();
    return (
      <BaseCollapsible.Panel
        ref={ref}
        data-slot="collapsible-content"
        className={mergeClassName(
          [
            holdHiddenInputs,
            // Room for a ring at the sides and, with the body's padding, at the top and the bottom.
            sideRoom,
            "-mt-1.5 -mb-1.5 data-starting-style:my-0 data-ending-style:my-0",
            "h-(--collapsible-panel-height) overflow-hidden text-sm wrap-break-word transition-[height,margin] duration-150 ease-out",
            "data-starting-style:h-0 data-ending-style:h-0 motion-reduce:transition-none",
          ],
          className,
        )}
        {...props}
      >
        <div ref={body} data-slot="collapsible-body" className="py-1.5">
          {children}
        </div>
      </BaseCollapsible.Panel>
    );
  },
);
