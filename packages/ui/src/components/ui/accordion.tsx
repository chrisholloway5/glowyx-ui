"use client";

import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { useRender } from "@base-ui/react/use-render";
import { ChevronDownIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type HTMLAttributes,
  type ReactElement,
  type RefAttributes,
} from "react";
import { useRevealInvalid } from "../../hooks/use-reveal-invalid.js";
import { clipWhileMoving } from "../../lib/clip-while-moving.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type AccordionProps<Value = unknown> = BaseAccordion.Root.Props<Value>;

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
      // For useRevealInvalid: whether opening one section closes another.
      data-multiple={props.multiple ? "" : undefined}
      hiddenUntilFound={hiddenUntilFound}
      className={mergeClassName(
        "flex w-full flex-col [:where(&)]:gap-(--glowyx-accordion-gap,revert-layer)",
        className,
      )}
      {...props}
    />
  );
  // forwardRef drops the type parameter, which ties `value` to what onValueChange is called with.
}) as <Value = unknown>(
  props: AccordionProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;

export type AccordionItemProps = BaseAccordion.Item.Props;

/** One section: an AccordionTrigger and its AccordionContent. Its `value` names it in the accordion's. */
export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(function AccordionItem(
  { className, ...props },
  ref,
) {
  return (
    <BaseAccordion.Item
      ref={ref}
      data-slot="accordion-item"
      className={mergeClassName(
        "border-border border-b-(length:--glowyx-accordion-line,var(--glowyx-line,1px)) last:border-b-0",
        className,
      )}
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

/**
 * The button that opens and closes its section, inside a heading. Its text names the open section.
 * Its focus ring reaches 8px past the text at each side. With a `px-*` of your own it stays inside.
 * The ring is an outline on `::before`, so `focus-visible:before:outline-*` changes it, not `ring-*`.
 */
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
              "flex flex-1 cursor-(--glowyx-cursor-action,pointer) items-start justify-between gap-4 rounded-md px-0 py-(--glowyx-accordion-pad,--spacing(4)) text-start font-medium text-sm wrap-anywhere focus-visible:outline-hidden",
              // The ring is the outline of a box inside the trigger. It stands off the question and
              // off what is below, takes up no room and makes nothing scroll. The box starts 12px
              // from the trigger's top and bottom, or less where the trigger has little padding.
              "forced-colors:focus-visible:outline-none [:where(&:is(:focus-visible,:has(.sr-only)))]:relative",
              "focus-visible:before:absolute focus-visible:before:inset-x-2 focus-visible:before:inset-y-[min(12px,50%-6px)]",
              "focus-visible:before:rounded-[calc(var(--radius)-10px)] focus-visible:before:outline-(length:--glowyx-ring-width,3px) focus-visible:before:outline-ring focus-visible:before:outline-offset-[5px]",
              // While the caller sets no `px-*`, which takes the place of our `px-0`.
              "focus-visible:[&[class~='px-0']]:before:inset-x-0",
              // disabled: is for a disabled fieldset, which sets no data-disabled on the buttons in it.
              "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
              "forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
              "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
              "[&>svg]:text-muted-foreground hover:[&>svg]:text-foreground data-panel-open:[&>svg]:rotate-180",
              // The browser doesn't replace the colour of an svg.
              "forced-colors:[&>svg]:text-current forced-colors:hover:[&>svg]:text-current",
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

interface PanelElementProps extends ComponentPropsWithoutRef<"div"> {
  as: AccordionContentProps["render"];
  state: BaseAccordion.Panel.State;
}

/**
 * The panel's element. It is a region, named by its trigger, only while it is open: a closed one is
 * still in the page, and a screen reader would list it as a landmark with nothing in it.
 */
const PanelElement = forwardRef<HTMLDivElement, PanelElementProps>(function PanelElement(
  { as, state, ...props },
  ref,
) {
  const empty = !state.open && props.role === "region";
  return useRender({
    render: typeof as === "function" ? (own) => as(own, state) : as,
    ref,
    props: empty ? { ...props, role: undefined, "aria-labelledby": undefined } : props,
  });
});

/**
 * What a section shows while it is open. Its children sit in one element of ours, so classes that lay
 * them out, such as `flex` and `gap-4`, go on an element of your own inside it. When its form is sent
 * and the form's first invalid field is in here, the section opens and that field takes the focus.
 */
export const AccordionContent = forwardRef<HTMLDivElement, AccordionContentProps>(
  function AccordionContent({ className, children, render, ...props }, ref) {
    const body = useRevealInvalid<HTMLDivElement>();
    return (
      <BaseAccordion.Panel
        ref={ref}
        data-slot="accordion-content"
        className={mergeClassName(
          [
            holdHiddenInputs,
            clipWhileMoving,
            "h-(--accordion-panel-height) text-sm data-starting-style:h-0 data-ending-style:h-0",
          ],
          className,
        )}
        render={(own, state) => <PanelElement {...own} as={render} state={state} />}
        {...props}
      >
        <div
          ref={body}
          data-slot="accordion-body"
          className="flow-root wrap-break-word pb-(--glowyx-accordion-pad,--spacing(4))"
        >
          {children}
        </div>
      </BaseAccordion.Panel>
    );
  },
);
