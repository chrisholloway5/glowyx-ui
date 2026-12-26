"use client";

import { cn } from "cn";
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { cardClasses } from "../../lib/card-classes.js";
import { coverEdge } from "../../lib/cover-edge.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";

type SetId = (id: string | undefined) => void;

/** Private: how a title and an explanation tell their section which ids they have. */
const SectionContext = createContext<{
  title: { id: string; set: SetId };
  description: { id: string; set: SetId };
} | null>(null);

/** The id of a part that says something about its section, which hears of it while it is there. */
function useSaying(given: string | undefined, section: { id: string; set: SetId } | undefined) {
  const id = given ?? section?.id;
  const set = section?.set;
  useEffect(() => {
    set?.(id);
    return () => set?.(undefined);
  }, [id, set]);
  return id;
}

export interface FormSectionOwnProps {
  /**
   * Where the title stands: `stacked` above the fields, `aside` beside them, `card` above them on a
   * card. `aside` is as `stacked` while the section is narrower than 40rem. Default `"stacked"`.
   */
  layout?: "stacked" | "aside" | "card" | undefined;
}

export type FormSectionProps = FormSectionOwnProps & PartProps<"section">;

// Between two sections there is more room than between two fields. Only between them, so that a
// section on its own brings no space.
const sectionLayouts = {
  stacked: "[[data-slot=form-section]+&]:pt-4",
  aside:
    "[[data-slot=form-section]+&]:mt-4 [[data-slot=form-section]+&]:border-border [[data-slot=form-section]+&]:border-t [[data-slot=form-section]+&]:pt-10",
  card: cardClasses,
};

const bodyLayouts = {
  stacked: "",
  aside: cn(
    "@min-[40rem]/form-section:grid @min-[40rem]/form-section:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @min-[40rem]/form-section:gap-x-10",
    // What follows the fields, such as the buttons, stays under them.
    "@min-[40rem]/form-section:[&>:not([data-slot=form-section-header])]:col-start-2",
  ),
  card: cn(
    "grow [&>*]:mx-6",
    // Actions are the card's foot, from edge to edge, also of a card that is as high as the one beside
    // it. The fill is opaque, for actions that stick.
    "[&>:has(+[data-slot=form-actions])]:mb-1",
    "[&>[data-slot=form-actions]]:mx-0 [&>[data-slot=form-actions]]:mt-auto [&>[data-slot=form-actions]]:-mb-6 [&>[data-slot=form-actions]]:px-6 [&>[data-slot=form-actions]]:pt-4 [&>[data-slot=form-actions]]:pb-4",
    "[&>[data-slot=form-actions]]:rounded-b-[calc(var(--radius)*1.25-1px)] [&>[data-slot=form-actions]]:border-border [&>[data-slot=form-actions]]:border-t [&>[data-slot=form-actions]]:shadow-none [&>[data-slot=form-actions]]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))]",
  ),
};

/**
 * A part of a long form, named by its `FormSectionTitle`. With `render={<fieldset />}` it is a
 * group, for fields that answer one question together.
 */
export const FormSection = forwardRef<HTMLElement, FormSectionProps>(function FormSection(
  { layout = "stacked", children, ...props },
  ref,
) {
  const id = useId();
  const [titleId, setTitle] = useState<string>();
  const [descriptionId, setDescription] = useState<string>();
  const says = useMemo(
    () => ({
      title: { id: `${id}-title`, set: setTitle },
      description: { id: `${id}-description`, set: setDescription },
    }),
    [id],
  );
  const body = (
    <SectionContext.Provider value={says}>
      <div
        data-slot="form-section-body"
        className={cn("flex min-w-0 flex-col gap-5", bodyLayouts[layout])}
      >
        {children}
      </div>
    </SectionContext.Provider>
  );
  return usePart(
    "section",
    "form-section",
    // The section is the container, so "aside" goes by its width and not by the window's.
    // A container has no width of its own: without this one, it is 0 wide in a parent that shrinks to fit.
    cn(
      "@container/form-section w-full min-w-0 [contain-intrinsic-inline-size:min(16rem,75vw)]",
      holdHiddenInputs,
      sectionLayouts[layout],
    ),
    { ...props, children: body },
    ref,
    {
      "data-layout": layout,
      "aria-labelledby": props["aria-label"] ? undefined : titleId,
      "aria-describedby": descriptionId,
    },
  );
});

export type FormSectionHeaderProps = PartProps<"div">;

/** Holds the title and the explanation. */
export const FormSectionHeader = forwardRef<HTMLElement, FormSectionHeaderProps>(
  function FormSectionHeader(props, ref) {
    return usePart("div", "form-section-header", "flex min-w-0 flex-col gap-1", props, ref);
  },
);

export type FormSectionTitleProps = PartProps<"div">;

/** Names its section. A `div` by default; pass `render={<h2 />}` (or any level) to fit the page. */
export const FormSectionTitle = forwardRef<HTMLElement, FormSectionTitleProps>(
  function FormSectionTitle(props, ref) {
    const id = useSaying(props.id, useContext(SectionContext)?.title);
    return usePart(
      "div",
      "form-section-title",
      "wrap-break-word font-semibold text-base text-foreground leading-snug tracking-tight",
      { ...props, id },
      ref,
    );
  },
);

export type FormSectionDescriptionProps = PartProps<"p">;

/** Says what the section is for. Pass `render={<div />}` for a list or several paragraphs. */
export const FormSectionDescription = forwardRef<HTMLElement, FormSectionDescriptionProps>(
  function FormSectionDescription(props, ref) {
    const id = useSaying(props.id, useContext(SectionContext)?.description);
    return usePart(
      "p",
      "form-section-description",
      "wrap-break-word text-muted-foreground text-sm",
      { ...props, id },
      ref,
    );
  },
);

export type FormSectionContentProps = PartProps<"div">;

/** Holds the fields, one below the other. For columns, put a `FormGrid` in it. */
export const FormSectionContent = forwardRef<HTMLElement, FormSectionContentProps>(
  function FormSectionContent(props, ref) {
    return usePart(
      "div",
      "form-section-content",
      cn("flex min-w-0 flex-col gap-(--glowyx-form-layout-gap,--spacing(6))", holdHiddenInputs),
      props,
      ref,
    );
  },
);

type Columns = 1 | 2 | 3 | 4 | 6;

const GridContext = createContext<Columns>(1);

/*
 * How the columns drop. A FormGrid's font size is the width of one field and one gap, and in a
 * container query `em` is the container's font size: `@min-[3em]` asks whether three fields fit,
 * whatever `minField` is. A child takes the first share of the row that is wide enough, and all of
 * it where the rest of the row would be too narrow for a field. Three columns are drawn on six
 * tracks, so that they can go down to two.
 */
const tracks: Record<Columns, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-6",
  4: "grid-cols-4",
  6: "grid-cols-6",
};

/** For a FormGridItem over 1, 2 … columns. A span with no entry takes the whole row. */
const spans: Record<Columns, string[]> = {
  1: [],
  2: ["@min-[2em]/form-grid:col-span-1"],
  3: [
    "@min-[2em]/form-grid:col-span-3 @min-[3em]/form-grid:col-span-2",
    "@min-[3em]/form-grid:col-span-4",
  ],
  4: [
    "@min-[2em]/form-grid:col-span-2 @min-[4em]/form-grid:col-span-1",
    "@min-[2em]/form-grid:col-span-2",
    "@min-[4em]/form-grid:col-span-3",
  ],
  6: [
    "@min-[2em]/form-grid:col-span-3 @min-[3em]/form-grid:col-span-2 @min-[6em]/form-grid:col-span-1",
    "@min-[2em]/form-grid:col-span-3 @min-[3em]/form-grid:col-span-2",
    "@min-[2em]/form-grid:col-span-3",
    "@min-[3em]/form-grid:col-span-4",
    "@min-[6em]/form-grid:col-span-5",
  ],
};

/** The same for the children that are no FormGridItem: one column each. */
const childSpans: Record<Columns, string> = {
  1: "",
  2: "@min-[2em]/form-grid:[&>:not([data-slot=form-grid-item])]:col-span-1",
  3: "@min-[2em]/form-grid:[&>:not([data-slot=form-grid-item])]:col-span-3 @min-[3em]/form-grid:[&>:not([data-slot=form-grid-item])]:col-span-2",
  4: "@min-[2em]/form-grid:[&>:not([data-slot=form-grid-item])]:col-span-2 @min-[4em]/form-grid:[&>:not([data-slot=form-grid-item])]:col-span-1",
  6: "@min-[2em]/form-grid:[&>:not([data-slot=form-grid-item])]:col-span-3 @min-[3em]/form-grid:[&>:not([data-slot=form-grid-item])]:col-span-2 @min-[6em]/form-grid:[&>:not([data-slot=form-grid-item])]:col-span-1",
};

const gaps = {
  sm: { column: "0.75rem", classes: "gap-y-4 @min-[2em]/form-grid:gap-x-3" },
  md: { column: "1rem", classes: "gap-y-6 @min-[2em]/form-grid:gap-x-4" },
  lg: { column: "1.5rem", classes: "gap-y-8 @min-[2em]/form-grid:gap-x-6" },
};

/*
 * How the controls of a row come to stand on one line, however high their labels are, while each
 * description and error stays right under its own control, however high the control beside it is. The
 * grid aligns its children by their baselines, and a grid's baseline is that of the first thing in
 * its first row. So each Field is a grid whose first two rows are for the label and for a
 * description above the control, and an empty box at the foot of these two gives the baseline.
 * Whatever has no row of its own comes after them, since the box fills them.
 */
const fieldRows = cn(
  "[&>[data-slot=field]]:grid [&>[data-slot=field]]:grid-cols-[minmax(0,1fr)] [&>[data-slot=field]]:gap-0",
  "[&>[data-slot=field]]:before:col-start-1 [&>[data-slot=field]]:before:row-span-2 [&>[data-slot=field]]:before:row-start-1 [&>[data-slot=field]]:before:self-end",
  "[&>[data-slot=field]>*]:col-start-1 [&>[data-slot=field]>*]:mt-1.5",
  // The label of a checkbox holds its control, so it stands where the others have theirs.
  "[&>[data-slot=field]>[data-slot=field-label]:has([role=checkbox],[role=switch])]:py-[calc((2.5rem-1lh)/2)]",
  "[&>[data-slot=field]>[data-slot=field-label]:not(:has([role=checkbox],[role=switch]))]:row-start-1 [&>[data-slot=field]>[data-slot=field-label]:not(:has([role=checkbox],[role=switch]))]:mt-0",
  "[&>[data-slot=field]>[data-slot=field-description]:has(~:not([data-slot^=field-],[aria-hidden],[type=hidden]))]:row-start-2",
  // A group's legend stands beside the labels: the baseline is under its first line.
  "[&>[data-slot=field]:has(>[data-slot=fieldset])]:before:row-end-2 [&>[data-slot=field]:has(>[data-slot=fieldset])]:before:h-[1lh] [&>[data-slot=field]:has(>[data-slot=fieldset])]:before:self-start [&>[data-slot=field]:has(>[data-slot=fieldset])]:before:text-sm [&>[data-slot=field]:has(>[data-slot=fieldset])]:before:leading-snug",
  "[&>[data-slot=field]>[data-slot=fieldset]]:row-start-1 [&>[data-slot=field]>[data-slot=fieldset]]:mt-0",
);

export interface FormGridOwnProps {
  /** The most columns there are. Default `2`. */
  columns?: Columns | undefined;
  /**
   * The least width of a field, as a CSS length. Where it doesn't fit, the row holds fewer fields.
   * Default `"11rem"`.
   */
  minField?: string | undefined;
  /** The space between the fields. Default `"md"`. */
  gap?: "sm" | "md" | "lg" | undefined;
}

export type FormGridProps = FormGridOwnProps & PartProps<"div">;

/**
 * Puts fields beside each other for as long as they fit. It goes by its own width and not by the
 * window's, so a form works in a drawer as on a page. Each child takes one column; `FormGridItem`
 * takes more.
 */
export const FormGrid = forwardRef<HTMLElement, FormGridProps>(function FormGrid(
  { columns = 2, minField = "11rem", gap = "md", style, children, ...props },
  ref,
) {
  const { column, classes } = gaps[gap];
  const cells = (
    <GridContext.Provider value={columns}>
      <div
        data-slot="form-grid-cells"
        className={cn(
          // The text goes back to its normal size here.
          "grid text-base",
          tracks[columns],
          classes,
          "[&>*]:min-w-0 [&>:is([data-slot=field],[data-slot=form-grid-item])]:self-baseline [&>:not([data-slot=field],[data-slot=form-grid-item])]:self-start [&>:not([data-slot=form-grid-item])]:col-span-full",
          childSpans[columns],
          fieldRows,
        )}
      >
        {children}
      </div>
    </GridContext.Provider>
  );
  return usePart(
    "div",
    "form-grid",
    // Not 0 wide in a parent that shrinks to fit: see FormSection.
    cn(
      "@container/form-grid w-full min-w-0 [contain-intrinsic-inline-size:min(16rem,75vw)]",
      holdHiddenInputs,
    ),
    { ...props, style: { fontSize: `calc(${minField} + ${column})`, ...style }, children: cells },
    ref,
  );
});

export interface FormGridItemOwnProps {
  /** How many columns it takes, or `"full"` for the whole row. Default `1`. */
  span?: number | "full" | undefined;
}

export type FormGridItemProps = FormGridItemOwnProps & PartProps<"div">;

/**
 * Holds a Field that takes several columns of a `FormGrid`, or something else, such as a button,
 * that stands on the line of the controls beside it.
 */
export const FormGridItem = forwardRef<HTMLElement, FormGridItemProps>(function FormGridItem(
  { span = 1, ...props },
  ref,
) {
  const columns = useContext(GridContext);
  return usePart(
    "div",
    "form-grid-item",
    cn(
      "col-span-full min-w-0",
      fieldRows,
      // Without a label, what is in it begins where the controls beside it do.
      "[&:not(:has(>:is([data-slot=field],[data-slot=fieldset])))]:before:mb-1.5 [&:not(:has(>:is([data-slot=field],[data-slot=fieldset])))]:before:block [&:not(:has(>:is([data-slot=field],[data-slot=fieldset])))]:grid",
      span === "full" ? undefined : spans[columns][span - 1],
    ),
    props,
    ref,
  );
});

/** Scrolls until `field`, which has just got the focus, isn't under `bar`. */
function uncover(field: HTMLElement, bar: Element) {
  const { top, bottom } = field.getBoundingClientRect();
  const over = bar.getBoundingClientRect();
  if (bottom <= over.top || top >= over.bottom) return;
  // The browser finds whatever has to scroll. 8px is for the focus ring.
  const { scrollMarginBottom } = field.style;
  field.style.scrollMarginBottom = `${over.height + 8}px`;
  field.scrollIntoView?.({ block: "nearest", behavior: "instant" });
  field.style.scrollMarginBottom = scrollMarginBottom;
}

export interface FormActionsOwnProps {
  /**
   * Where the buttons stand. `between` puts the first at the start and the others at the end, where
   * one on its own stands as well. Default `"start"`.
   */
  align?: "start" | "end" | "between" | undefined;
  /** Keeps the buttons at the bottom of the screen while the form is longer. Default `false`. */
  sticky?: boolean | undefined;
  /**
   * On a phone, puts the buttons below each other at full width, in the same order. Default `true`,
   * but `false` with `sticky`, where a stack would cover half the screen.
   */
  stackOnPhone?: boolean | undefined;
}

export type FormActionsProps = FormActionsOwnProps & PartProps<"div">;

const alignments = {
  start: "justify-start",
  end: "justify-end",
  between: "justify-end [&>:first-child:not(:only-child)]:me-auto",
};

/** Holds the buttons of a form, in the order you write them. */
export const FormActions = forwardRef<HTMLElement, FormActionsProps>(function FormActions(
  { align = "start", sticky = false, stackOnPhone = !sticky, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current as HTMLElement);

  const watch = useCallback(
    (bar: HTMLElement) => {
      // Actions that stick do so within their parent, so nothing outside it gets under them.
      const parent = sticky && bar.parentElement;
      if (!parent) return;
      let pressed: EventTarget | null = null;
      const onPress = ({ target }: MouseEvent) => {
        pressed = target;
        // The browser moves the focus as soon as this event is over.
        setTimeout(() => {
          pressed = null;
        });
      };
      const onFocus = ({ target }: FocusEvent) => {
        const field = target as HTMLElement;
        // What is under a pointer stays where it is: it would move away before the click.
        if (bar.contains(field) || field.contains(pressed as Node | null)) return;
        // By then the browser has scrolled by itself.
        requestAnimationFrame(() => uncover(field, bar));
      };
      parent.addEventListener("mousedown", onPress, true);
      parent.addEventListener("focusin", onFocus);
      const uncoverEdge = coverEdge(bar);
      return () => {
        uncoverEdge();
        parent.removeEventListener("mousedown", onPress, true);
        parent.removeEventListener("focusin", onFocus);
      };
    },
    [sticky],
  );
  useAttach(ref, watch);

  return usePart(
    "div",
    "form-actions",
    cn(
      "flex min-w-0 flex-wrap items-center gap-3",
      alignments[align],
      stackOnPhone &&
        "max-sm:flex-col max-sm:flex-nowrap max-sm:items-stretch max-sm:[&>:first-child:not(:only-child)]:me-0",
      sticky &&
        // `data-sticky:`, because styles.css leaves the bare word out: it stands in too many comments.
        // The shadow covers the focus rings of the fields that pass under it. A margin would do so as
        // well, but make a parent without padding scroll sideways.
        "data-sticky:sticky bottom-(--glowyx-inset-bottom,0px) z-10 border-border border-t bg-(--glowyx-form-actions-fill,var(--background)) pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[-0.25rem_0_var(--glowyx-form-actions-fill,var(--background)),0.25rem_0_var(--glowyx-form-actions-fill,var(--background))]",
    ),
    props,
    ref,
    { "data-align": align, "data-sticky": sticky ? "" : undefined },
  );
});

export interface FieldMarkOwnProps {
  /** What the field is. Default `"optional"`. */
  kind?: "required" | "optional" | undefined;
  /** The words: shown for `optional`, for screen readers beside the star. Default "(optional)" or "required". */
  label?: string | undefined;
}

export type FieldMarkProps = FieldMarkOwnProps & Omit<PartProps<"span">, "children">;

/** Goes into a `FieldLabel`, after its text. Mark only the rarer kind in a form. */
export const FieldMark = forwardRef<HTMLElement, FieldMarkProps>(function FieldMark(
  { kind = "optional", label = kind === "required" ? "required" : "(optional)", ...props },
  ref,
) {
  const required = kind === "required";
  const star = (
    <>
      <span aria-hidden="true">*</span>
      <span data-slot="field-mark-text" className="sr-only">
        {label}
      </span>
    </>
  );
  return usePart(
    "span",
    "field-mark",
    cn(
      "relative -ms-1 self-start",
      required ? "text-destructive" : "font-normal text-muted-foreground",
    ),
    { ...props, children: required ? star : label } as PartProps<"span">,
    ref,
    { "data-kind": kind },
  );
});
