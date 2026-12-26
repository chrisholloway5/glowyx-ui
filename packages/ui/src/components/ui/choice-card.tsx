"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { Checkbox, type CheckboxProps } from "./checkbox.js";
import { RadioGroupItem, type RadioGroupItemProps } from "./radio-group.js";
import { Switch, type SwitchProps } from "./switch.js";

type Size = "sm" | "md" | "lg";
type Layout = "row" | "stack";
type Indicator = "start" | "end" | "corner" | "none";

export interface ChoiceCardOwnProps {
  /** The room inside, and the text. Default `"md"`. */
  size?: Size | undefined;
  /** Media beside the text, or above it. Default `"row"`. */
  layout?: Layout | undefined;
  /**
   * Where the radio button or the checkbox stands: before the text, after it, or in the card's top
   * corner. `"none"` is for pictures: a tick shows in the corner once the card is chosen. Default
   * `"start"`.
   */
  indicator?: Indicator | undefined;
  /** Classes for the card. */
  className?: string | undefined;
  /** The style of the card. */
  style?: CSSProperties | undefined;
  /** The parts: ChoiceCardMedia first, then the title, the description and the meta. */
  children?: ReactNode | undefined;
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** What the parts of a card take from it. */
const CardContext = createContext<{
  titleId: string | undefined;
  layout: Layout;
  size: Size;
  /** Takes the id of a part that describes the choice, and returns what takes it back. */
  describe: (id: string) => () => void;
}>({ titleId: undefined, layout: "row", size: "md", describe: () => () => {} });

/** What a press in the card doesn't pass on to the control. */
const pressable = `a,button,input,select,textarea,label,summary,[role=button],[tabindex],[contenteditable],[data-slot=choice-card-meta][data-interactive]`;

/** Passes a press anywhere on the card on to its control, as a label would. */
function pressControl(event: MouseEvent<HTMLElement>) {
  const card = event.currentTarget;
  const target = event.target as Element;
  const control = card.querySelector<HTMLElement>("[data-slot=choice-card-control]");
  if (event.defaultPrevented || !control || control.hasAttribute("data-disabled")) return;
  // What is portalled out of the card isn't in it, though its events come by here.
  if (!card.contains(target)) return;
  const stop = target.closest(pressable);
  if (stop && stop !== card && card.contains(stop)) return;
  // Somebody has marked a text in it, to copy it.
  const selection = event.detail > 0 && card.ownerDocument.getSelection();
  if (selection && !selection.isCollapsed && card.contains(selection.anchorNode)) return;
  control.focus({ preventScroll: true });
  control.click();
}

/**
 * What `choiceClasses.selected` and `.states` do, but for the card's own control alone: a switch in
 * the meta that is on, or a stepper at its minimum, says nothing about the card.
 */
const stateClasses = [
  // In :where, so that every other state wins over it.
  "[@media(hover:hover)]:[&:where(:hover:not(:has(>:is([data-disabled],[data-readonly]))))]:[--choice-edge:color-mix(in_oklab,var(--input)_60%,var(--foreground))]",
  "has-[>[data-checked]]:inset-ring has-[>[data-checked]]:inset-ring-(color:--choice-edge) has-[>[data-checked]]:[--choice-edge:var(--primary)]",
  "has-[>[data-checked]]:[--choice-bg:color-mix(in_oklab,var(--primary)_8%,var(--background))]",
  // In the dark, what is chosen gives a little light.
  "has-[>[data-checked]]:shadow-[0_0_1.25rem_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*28%),transparent)]",
  // Drawn over a picture that runs to the edge, which would cover the ring of the frame.
  "after:pointer-events-none after:absolute after:inset-0 after:rounded-[calc(var(--glowyx-choice-card-radius,var(--radius))-1px)] has-[>[data-checked]]:after:inset-ring has-[>[data-checked]]:after:inset-ring-(color:--choice-edge)",
  "forced-colors:has-[>[data-checked]]:border-[Highlight]",
  // The control's ring goes around the card.
  "has-[>[data-slot=choice-card-control]:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[>[data-slot=choice-card-control]:focus-visible]:ring-ring",
  "has-[>[data-slot=choice-card-control]:focus-visible]:ring-offset-[length:var(--glowyx-ring-offset,2px)] has-[>[data-slot=choice-card-control]:focus-visible]:ring-offset-background",
  "has-[>[data-slot=choice-card-control]:focus-visible]:outline-hidden",
  // An error of a group is said once, below it. Only what stands alone turns red as a whole.
  "[&:not([role=group]_*,[role=radiogroup]_*):has(>:is([data-invalid],[aria-invalid=true]))]:[--choice-edge:var(--destructive)]",
  "forced-colors:[&:not([role=group]_*,[role=radiogroup]_*):has(>:is([data-invalid],[aria-invalid=true]))]:border-dashed",
  // Read-only keeps its contrast and loses what invites a press.
  "[&:has(>[data-readonly])]:cursor-default [&:has(>[data-readonly])]:[--choice-bg:var(--muted)]",
  // What describes a disabled card may say why it is, so that isn't dimmed with the rest.
  "has-[>[data-disabled]]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[>[data-disabled]]:[&>:not([data-slot=choice-card-description],[data-slot=choice-card-meta])]:opacity-50!",
  "forced-colors:[&:has(>[data-disabled])]:border-[GrayText] forced-colors:[&:has(>[data-disabled])]:text-[GrayText]",
  "forced-colors:has-[>[data-disabled]]:[&>*]:opacity-100!",
].join(" ");

const layoutClasses = {
  // The columns: control, media, text, meta, control. What isn't there takes no room, so the parts
  // have margins and not a gap.
  row: [
    // A long price wraps before it leaves the title no room.
    "grid-cols-[auto_auto_minmax(0,1fr)_fit-content(50%)_auto] grid-rows-[auto_1fr] items-start",
    // A title alone stands in the middle of its icon, and in the first row: in a card that a
    // neighbour makes higher, it stays on one line with the neighbour's.
    "not-has-[>[data-slot=choice-card-description]]:items-center not-has-[>[data-slot=choice-card-description]]:*:row-end-2",
  ].join(" "),
  // The last row takes what a higher neighbour leaves over, so that prices stand on one line.
  stack: [
    "grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_1fr] items-start",
    "has-[>[data-slot=choice-card-media]]:grid-rows-[auto_auto_1fr]",
  ].join(" "),
};

const controlClasses = {
  row: { start: "col-start-1 row-start-1 me-3", end: "col-start-5 row-start-1 ms-3" },
  stack: {
    start:
      "col-start-1 row-start-1 me-3 [[data-slot=choice-card]:has(>[data-slot=choice-card-media])>&]:row-start-2",
    end: "col-start-3 row-start-1 ms-3 [[data-slot=choice-card]:has(>[data-slot=choice-card-media])>&]:row-start-2",
  },
};

/** A control in the corner: on the title's first line, or on the picture above it. */
const cornerClasses = {
  sm: "end-(--glowyx-choice-card-pad,--spacing(3)) top-[calc(var(--glowyx-choice-card-pad,--spacing(3))+(1lh-1rem)/2)]",
  md: "end-(--glowyx-choice-card-pad,--spacing(4)) top-[calc(var(--glowyx-choice-card-pad,--spacing(4))+(1lh-1rem)/2)]",
  lg: "end-(--glowyx-choice-card-pad,--spacing(5)) top-[calc(var(--glowyx-choice-card-pad,--spacing(5))+(1lh-1rem)/2)]",
};
const onPicture =
  "[[data-slot=choice-card]:has(>[data-slot=choice-card-media][data-variant=picture])>&]:end-3 [[data-slot=choice-card]:has(>[data-slot=choice-card-media][data-variant=picture])>&]:top-3";

/** Room for it beside the text. Media in a stack stand there instead. */
const pads = {
  sm: "p-(--glowyx-choice-card-pad,--spacing(3))",
  md: "p-(--glowyx-choice-card-pad,--spacing(4))",
  lg: "p-(--glowyx-choice-card-pad,--spacing(5))",
};
const cornerRoom = {
  row: {
    sm: "pe-[calc(var(--glowyx-choice-card-pad,--spacing(3))+1.75rem)]",
    md: "pe-[calc(var(--glowyx-choice-card-pad,--spacing(4))+1.75rem)]",
    lg: "pe-[calc(var(--glowyx-choice-card-pad,--spacing(5))+1.75rem)]",
  },
  stack: {
    sm: "not-has-[>[data-slot=choice-card-media]]:pe-[calc(var(--glowyx-choice-card-pad,--spacing(3))+1.75rem)]",
    md: "not-has-[>[data-slot=choice-card-media]]:pe-[calc(var(--glowyx-choice-card-pad,--spacing(4))+1.75rem)]",
    lg: "not-has-[>[data-slot=choice-card-media]]:pe-[calc(var(--glowyx-choice-card-pad,--spacing(5))+1.75rem)]",
  },
};

// The middle of the title's first line. A Switch is 24px high.
const firstLine = {
  small: "mt-[calc((1lh-1rem)/2)]",
  switch: "my-[calc((1lh-1.5rem)/2)]",
};

/** The card, the names of its control, and where that stands. */
function useCard(
  {
    size = "md",
    layout = "row",
    indicator = "start",
    className,
    style,
    children,
  }: ChoiceCardOwnProps,
  props: {
    "aria-label"?: string | undefined;
    "aria-labelledby"?: string | undefined;
    "aria-describedby"?: string | undefined;
  },
  kind: "radio" | "checkbox" | "switch",
) {
  const titleId = useId();
  const [descriptions, setDescriptions] = useState<readonly string[]>([]);
  const context = useMemo(
    () => ({
      titleId,
      layout,
      size,
      describe: (id: string) => {
        setDescriptions((ids) => [...ids, id]);
        return () => setDescriptions((ids) => ids.filter((each) => each !== id));
      },
    }),
    [titleId, layout, size],
  );
  const inCorner = indicator === "corner" || indicator === "none";
  const control = {
    "data-slot": "choice-card-control",
    "aria-labelledby": props["aria-labelledby"] ?? (props["aria-label"] ? undefined : titleId),
    "aria-describedby":
      [props["aria-describedby"], ...descriptions].filter(Boolean).join(" ") || undefined,
    className: cn(
      !inCorner && controlClasses[layout][indicator],
      !inCorner && firstLine[kind === "switch" ? "switch" : "small"],
      // Above a picture.
      inCorner && ["absolute z-1", cornerClasses[size], layout === "stack" && onPicture],
      // Its ring goes around the card, and so does its outline in forced colours.
      "forced-colors:[&:focus-visible]:outline-none [&:focus-visible]:ring-0 [&:focus-visible]:ring-offset-0",
      // Still there for the keys and for screen readers. The tick stands in for it.
      indicator === "none" && "opacity-0!",
      // The group is wrong: its marks say so, without a red frame for each card.
      "[[aria-invalid=true]:is([role=group],[role=radiogroup])_&]:border-destructive",
    ),
  };

  const draw = (controlNode: ReactNode) => (
    // biome-ignore lint/a11y/noStaticElementInteractions: for the mouse and touch; the control in it has the role, the name and the keys
    // biome-ignore lint/a11y/useKeyWithClickEvents: the control has them
    <div
      data-slot="choice-card"
      data-layout={layout}
      data-size={size}
      className={cn(
        choiceClasses.surface,
        choiceClasses.size[size],
        stateClasses,
        "grid gap-0 rounded-(--glowyx-choice-card-radius,--theme(--radius-lg))",
        pads[size],
        layoutClasses[layout],
        inCorner && cornerRoom[layout][size],
        className,
      )}
      style={style}
      onClick={pressControl}
    >
      <CardContext.Provider value={context}>
        {controlNode}
        {indicator === "none" && (
          <span
            aria-hidden="true"
            data-slot="choice-card-tick"
            className="absolute end-3 top-3 z-1 hidden size-6 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background peer-data-checked:flex forced-colors:border [&_svg]:size-3.5"
          >
            <CheckIcon />
          </span>
        )}
        {children}
      </CardContext.Provider>
    </div>
  );
  return { control, draw };
}

/** Takes the card's own props out of the control's. */
function split<Props extends ChoiceCardOwnProps>(props: Props) {
  const { size, layout, indicator, className, style, children, ...rest } = props;
  return [{ size, layout, indicator, className, style, children }, rest] as const;
}

type ControlProps<Props> = Omit<Props, keyof ChoiceCardOwnProps | "render">;

export interface RadioCardProps extends ChoiceCardOwnProps, ControlProps<RadioGroupItemProps> {}

/**
 * One choice of a RadioGroup, as a card that can be pressed anywhere. `className` and `style` are the
 * card's; every other prop goes to the radio button.
 */
export const RadioCard = forwardRef<HTMLElement, RadioCardProps>(function RadioCard(props, ref) {
  const [own, rest] = split(props);
  const { control, draw } = useCard(own, rest, "radio");
  // In a Field, Base UI gives every radio button the Field's own label and hint. These stay with the
  // group, as in SegmentedControl.
  return (
    <BaseField.Root render={contentsOnly}>
      {draw(<RadioGroupItem ref={ref} {...rest} {...control} />)}
    </BaseField.Root>
  );
});

export interface CheckboxCardProps extends ChoiceCardOwnProps, ControlProps<CheckboxProps> {}

/**
 * A checkbox as a card that can be pressed anywhere, in a CheckboxGroup or alone. `className` and
 * `style` are the card's; every other prop goes to the checkbox.
 */
export const CheckboxCard = forwardRef<HTMLElement, CheckboxCardProps>(
  function CheckboxCard(props, ref) {
    const [own, rest] = split(props);
    const { control, draw } = useCard(own, rest, "checkbox");
    return draw(<Checkbox ref={ref} {...rest} {...control} />);
  },
);

export interface SwitchCardProps
  extends Omit<ChoiceCardOwnProps, "indicator">,
    ControlProps<SwitchProps> {
  /** Where the switch stands: before the text, or after it. Default `"end"`. */
  indicator?: "start" | "end" | undefined;
}

/**
 * A setting as a card that can be pressed anywhere. `className` and `style` are the card's; every
 * other prop goes to the switch.
 */
export const SwitchCard = forwardRef<HTMLElement, SwitchCardProps>(function SwitchCard(props, ref) {
  const [own, rest] = split<ChoiceCardOwnProps & typeof props>({
    ...props,
    indicator: props.indicator ?? "end",
  });
  const { control, draw } = useCard(own, rest, "switch");
  return draw(<Switch ref={ref} {...rest} {...control} />);
});

export interface ChoiceCardMediaOwnProps {
  /** An icon in a quiet square, or a picture that runs to the card's edges. Default `"icon"`. */
  variant?: "icon" | "picture" | undefined;
}

export type ChoiceCardMediaProps = ChoiceCardMediaOwnProps & PartProps<"span">;

const pictureEdges = {
  sm: "-mx-(--glowyx-choice-card-pad,--spacing(3)) -mt-(--glowyx-choice-card-pad,--spacing(3)) mb-(--glowyx-choice-card-pad,--spacing(3))",
  md: "-mx-(--glowyx-choice-card-pad,--spacing(4)) -mt-(--glowyx-choice-card-pad,--spacing(4)) mb-(--glowyx-choice-card-pad,--spacing(4))",
  lg: "-mx-(--glowyx-choice-card-pad,--spacing(5)) -mt-(--glowyx-choice-card-pad,--spacing(5)) mb-(--glowyx-choice-card-pad,--spacing(5))",
};

/**
 * An icon, or a picture for a card with `layout="stack"`. A picture is cut to 16 by 9: another shape
 * is a class such as `aspect-square`. Give it an `alt`, or an empty one if the title says it.
 */
export const ChoiceCardMedia = forwardRef<HTMLElement, ChoiceCardMediaProps>(
  function ChoiceCardMedia({ variant = "icon", ...props }, ref) {
    const { layout, size } = useContext(CardContext);
    return usePart(
      "span",
      "choice-card-media",
      cn(
        layout === "row" ? "col-start-2 row-span-2 row-start-1 me-3" : "col-span-full row-start-1",
        variant === "icon" && [
          "flex size-10 items-center justify-center rounded-md bg-muted text-muted-foreground",
          "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
          layout === "stack" && "mb-3",
        ],
        variant === "picture" && [
          "block aspect-video overflow-hidden bg-muted [&>*]:block [&>*]:size-full [&>*]:object-cover",
          layout === "row"
            ? "w-24 rounded-md"
            : [
                "rounded-t-[calc(var(--glowyx-choice-card-radius,var(--radius))-1px)]",
                pictureEdges[size],
              ],
        ],
      ),
      props,
      ref,
      { "data-variant": variant },
    );
  },
);

export type ChoiceCardTitleProps = Omit<PartProps<"span">, "id">;

/** The name of the choice, which screen readers read. */
export const ChoiceCardTitle = forwardRef<HTMLElement, ChoiceCardTitleProps>(
  function ChoiceCardTitle(props, ref) {
    const { titleId, layout } = useContext(CardContext);
    return usePart(
      "span",
      "choice-card-title",
      cn("min-w-0 font-medium wrap-break-word", layout === "row" ? "col-start-3" : "col-start-2"),
      { ...props, id: titleId },
      ref,
    );
  },
);

/** Puts a part among those that describe the choice. */
function useDescription(ownId: string | undefined, on = true): string {
  const { describe } = useContext(CardContext);
  const madeId = useId();
  const id = ownId ?? madeId;
  useEffect(() => (on ? describe(id) : undefined), [describe, id, on]);
  return id;
}

export type ChoiceCardDescriptionProps = PartProps<"span">;

/** What screen readers read after the name. For a list or several paragraphs, pass `render={<div />}`. */
export const ChoiceCardDescription = forwardRef<HTMLElement, ChoiceCardDescriptionProps>(
  function ChoiceCardDescription(props, ref) {
    const { layout } = useContext(CardContext);
    const id = useDescription(props.id);
    return usePart(
      "span",
      "choice-card-description",
      cn(
        "mt-0.5 min-w-0 text-muted-foreground wrap-break-word",
        layout === "row" ? "col-start-3" : "col-start-2",
      ),
      { ...props, id },
      ref,
    );
  },
);

export interface ChoiceCardMetaOwnProps {
  /**
   * Says that a link, a button or another control is in it: a press there does its own work and doesn't choose the
   * card, and it isn't read with the choice. Default `false`.
   */
  interactive?: boolean | undefined;
}

export type ChoiceCardMetaProps = ChoiceCardMetaOwnProps & PartProps<"span">;

/** A price, a Badge or a link: at the end of the row, or below the text of a stack. */
export const ChoiceCardMeta = forwardRef<HTMLElement, ChoiceCardMetaProps>(function ChoiceCardMeta(
  { interactive = false, ...props },
  ref,
) {
  const { layout } = useContext(CardContext);
  const id = useDescription(props.id, !interactive);
  return usePart(
    "span",
    "choice-card-meta",
    cn(
      "font-medium [[data-slot=choice-card]:has(>[data-disabled])>&]:text-muted-foreground",
      layout === "row"
        ? "col-start-4 row-span-2 row-start-1 ms-3 text-end"
        : "col-start-2 mt-3 self-end justify-self-start",
      interactive && "cursor-auto",
    ),
    { ...props, id },
    ref,
    { "data-interactive": interactive ? "" : undefined },
  );
});

export interface ChoiceCardGroupOwnProps {
  /** The most columns there are. Fewer when the group has no room for them. Default `1`. */
  columns?: 1 | 2 | 3 | 4 | undefined;
  /** The narrowest a card may get before a column goes. Default `"14rem"`. */
  minWidth?: string | undefined;
}

export interface ChoiceCardGroupProps
  extends ChoiceCardGroupOwnProps,
    HTMLAttributes<HTMLDivElement> {}

/** Lays the cards out in columns, all equally high. Put it inside a RadioGroup or a CheckboxGroup. */
export const ChoiceCardGroup = forwardRef<HTMLDivElement, ChoiceCardGroupProps>(
  function ChoiceCardGroup({ columns = 1, minWidth = "14rem", className, style, ...props }, ref) {
    // As many as fit, but none narrower than its share of `columns`. By the group's own width, so it
    // holds in a side panel too. The tenth of a pixel is for how browsers round.
    const share = `calc((100% - ${columns - 1} * var(--glowyx-choice-card-gap, 0.75rem)) / ${columns} - 0.1px)`;
    return (
      <div
        ref={ref}
        data-slot="choice-card-group"
        className={cn(
          "grid content-start gap-(--glowyx-choice-card-gap,--spacing(3))",
          columns > 1 && "auto-rows-fr",
          className,
        )}
        style={{
          gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, max(${minWidth}, ${share})), 1fr))`,
          ...style,
        }}
        {...props}
      />
    );
  },
);
