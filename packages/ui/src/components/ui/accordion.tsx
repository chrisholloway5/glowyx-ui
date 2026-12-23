"use client";

import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { ChevronDownIcon } from "lucide-react";
import { forwardRef, type HTMLAttributes } from "react";
import { useRevealInvalid } from "../../hooks/use-reveal-invalid.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type AccordionProps = BaseAccordion.Root.Props;

/**
 * A stack of sections. `hiddenUntilFound` defaults to true, where Base UI's default is false:
 * closed panels stay in the page, so find in page and search engines reach their text.
 */
export const Accordion = forwardRef<HTMLDivElement, AccordionProps>(function Accordion(
  { className, hiddenUntilFound = true, ...props },
  ref,
) {
  return (
    <BaseAccordion.Root
      ref={ref}
      data-slot="accordion"
      hiddenUntilFound={hiddenUntilFound}
      className={mergeClassName("flex w-full flex-col", className)}
      {...props}
    />
  );
});

export type AccordionItemProps = BaseAccordion.Item.Props;

export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(function AccordionItem(
  { className, ...props },
  ref,
) {
  return (
    <BaseAccordion.Item
      ref={ref}
      data-slot="accordion-item"
      className={mergeClassName("border-border border-b last:border-b-0", className)}
      {...props}
    />
  );
});

const headings = {
  2: (props: HTMLAttributes<HTMLHeadingElement>) => <h2 {...props} />,
  3: (props: HTMLAttributes<HTMLHeadingElement>) => <h3 {...props} />,
  4: (props: HTMLAttributes<HTMLHeadingElement>) => <h4 {...props} />,
  5: (props: HTMLAttributes<HTMLHeadingElement>) => <h5 {...props} />,
  6: (props: HTMLAttributes<HTMLHeadingElement>) => <h6 {...props} />,
};

export interface AccordionTriggerProps extends BaseAccordion.Trigger.Props {
  /** The level of the heading that holds the trigger. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}

export const AccordionTrigger = forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  function AccordionTrigger({ className, children, headingLevel = 3, ...props }, ref) {
    return (
      <BaseAccordion.Header
        data-slot="accordion-header"
        render={headings[headingLevel]}
        className="flex"
      >
        <BaseAccordion.Trigger
          ref={ref}
          data-slot="accordion-trigger"
          className={mergeClassName(
            [
              "flex flex-1 cursor-pointer items-start justify-between gap-4 rounded-md py-4 text-start font-medium text-sm wrap-anywhere focus-visible:outline-hidden",
              "focus-visible:ring-[3px] focus-visible:ring-ring",
              "data-disabled:cursor-not-allowed data-disabled:opacity-50",
              "[&>svg]:text-muted-foreground hover:[&>svg]:text-foreground data-panel-open:[&>svg]:rotate-180",
            ],
            className,
          )}
          {...props}
        >
          {children}
          <ChevronDownIcon
            aria-hidden="true"
            data-slot="accordion-icon"
            className="size-4 shrink-0 translate-y-0.5 transition-transform duration-150 motion-reduce:transition-none"
          />
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
    );
  },
);

export type AccordionContentProps = BaseAccordion.Panel.Props;

/**
 * What a section shows while it is open. When its form is sent and the form's first invalid field is
 * in here, the section opens and that field takes the focus.
 */
export const AccordionContent = forwardRef<HTMLDivElement, AccordionContentProps>(
  function AccordionContent({ className, children, ...props }, ref) {
    const body = useRevealInvalid<HTMLDivElement>();
    return (
      <BaseAccordion.Panel
        ref={ref}
        data-slot="accordion-content"
        className={mergeClassName(
          [
            holdHiddenInputs,
            "h-(--accordion-panel-height) overflow-hidden text-sm transition-[height] duration-150 ease-out",
            "data-starting-style:h-0 data-ending-style:h-0 motion-reduce:transition-none",
          ],
          className,
        )}
        {...props}
      >
        <div ref={body} data-slot="accordion-body" className="wrap-break-word pb-4">
          {children}
        </div>
      </BaseAccordion.Panel>
    );
  },
);
