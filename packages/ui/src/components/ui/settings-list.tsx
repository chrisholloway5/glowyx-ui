"use client";

import { cn } from "cn";
import { ChevronRightIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type MouseEventHandler,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { labelClasses } from "../../lib/label-classes.js";
import { Collapsible, CollapsibleContent } from "./collapsible.js";
import {
  Field,
  FieldDescription,
  FieldLabel,
  type FieldLabelProps,
  type FieldProps,
} from "./field.js";

type Variant = "card" | "separated" | "plain";
type Size = "sm" | "md" | "lg";

const ListContext = createContext<{ variant: Variant; size: Size }>({
  variant: "card",
  size: "md",
});

/** What stands around rows, whether they are in a group or straight in the list. */
const frames: Record<Variant, string> = {
  plain: "",
  card: "rounded-(--glowyx-radius-card,--theme(--radius-xl)) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
  separated: "",
};

const listFrames: Record<Variant, string> = {
  plain: "has-[>[data-slot=settings-row]]:gap-0",
  card: "has-[>[data-slot=settings-row]]:gap-0 has-[>[data-slot=settings-row]]:rounded-(--glowyx-radius-card,--theme(--radius-xl)) has-[>[data-slot=settings-row]]:border-(length:--glowyx-line,1px) has-[>[data-slot=settings-row]]:border-border has-[>[data-slot=settings-row]]:bg-card has-[>[data-slot=settings-row]]:text-card-foreground has-[>[data-slot=settings-row]]:shadow-foreground/6 has-[>[data-slot=settings-row]]:shadow-xs",
  separated: "has-[>[data-slot=settings-row]]:gap-0",
};

export interface SettingsListOwnProps {
  /**
   * What holds the rows together: `card` puts each group on a card, `separated` draws only the lines
   * between the rows, `plain` draws nothing. Default `"card"`.
   */
  variant?: Variant | undefined;
  /** The height of the rows and the size of their text. Default `"md"`. */
  size?: Size | undefined;
}

export type SettingsListProps = SettingsListOwnProps & PartProps<"div">;

/** Rows of settings: in `SettingsGroup`s, or a few of them straight in here. */
export const SettingsList = forwardRef<HTMLElement, SettingsListProps>(function SettingsList(
  { variant = "card", size = "md", children, ...props },
  ref,
) {
  const look = useMemo(() => ({ variant, size }), [variant, size]);
  return usePart(
    "div",
    "settings-list",
    cn("flex w-full min-w-0 flex-col gap-8", listFrames[variant]),
    { ...props, children: <ListContext.Provider value={look}>{children}</ListContext.Provider> },
    ref,
    { "data-variant": variant, "data-size": size },
  );
});

export interface SettingsGroupOwnProps {
  /** The heading above the rows, which names the group. */
  title?: ReactNode | undefined;
  /** A sentence under the heading. */
  description?: ReactNode | undefined;
  /** The level of the heading. Default `2`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}

export type SettingsGroupProps = SettingsGroupOwnProps & Omit<PartProps<"section">, "title">;

/** Rows that belong together, with a heading. Without a `title`, give it an `aria-label`. */
export const SettingsGroup = forwardRef<HTMLElement, SettingsGroupProps>(function SettingsGroup(
  { title, description, headingLevel = 2, children, ...props },
  ref,
) {
  const { variant } = useContext(ListContext);
  const id = useId();
  const Heading = `h${headingLevel}` as const;
  const hasTitle = title != null && title !== false && title !== "";
  const hasDescription = description != null && description !== false && description !== "";
  const body = (
    <>
      {(hasTitle || hasDescription) && (
        <div data-slot="settings-group-header" className="flex flex-col gap-1">
          {hasTitle && (
            <Heading
              id={`${id}-title`}
              data-slot="settings-group-title"
              className="wrap-break-word font-semibold text-base text-foreground leading-snug tracking-tight"
            >
              {title}
            </Heading>
          )}
          {hasDescription && (
            <p
              data-slot="settings-group-description"
              className="wrap-break-word text-muted-foreground text-sm"
            >
              {description}
            </p>
          )}
        </div>
      )}
      <div data-slot="settings-group-rows" className={cn("flex min-w-0 flex-col", frames[variant])}>
        {children}
      </div>
    </>
  );
  return usePart(
    "section",
    "settings-group",
    "flex min-w-0 flex-col gap-3",
    { ...props, children: body },
    ref,
    { "aria-labelledby": hasTitle && !props["aria-label"] ? `${id}-title` : undefined },
  );
});

interface Row {
  /** Where the row leads, or what it does, if the whole row is one link. */
  link: { href: string | undefined; onClick: Handler | undefined; disabled: boolean } | null;
  /** The ids of the value and of the description, while they are there. A Field does this by itself. */
  valueId: string;
  descriptionId: string;
  /** Tells the row of the value or of the description, for as long as it is there. */
  tell: (id: string) => () => void;
  saying: readonly string[];
}

type Handler = MouseEventHandler<HTMLElement>;

const RowContext = createContext<Row | null>(null);

type FieldOwn =
  | "name"
  | "disabled"
  | "invalid"
  | "validate"
  | "validationMode"
  | "validationDebounceTime"
  | "dirty"
  | "touched"
  | "actionsRef";

export interface SettingsRowOwnProps extends Pick<FieldProps, FieldOwn> {
  /** Where the icon and the control stand beside a text of several lines. Default `"center"`. */
  align?: "center" | "start" | undefined;
  /** Makes the whole row a link to another page, with an arrow at its end. */
  href?: string | undefined;
  /** Makes the whole row a button that opens something, with an arrow. With `href`, runs before the link. */
  onClick?: Handler | undefined;
}

export type SettingsRowProps = SettingsRowOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof SettingsRowOwnProps>;

const rowSizes: Record<Size, string> = {
  sm: "[--glowyx-settings-space:--spacing(2.5)] [--glowyx-settings-min:--spacing(12)]",
  md: "[--glowyx-settings-space:--spacing(3.5)] [--glowyx-settings-min:--spacing(14)]",
  lg: "[--glowyx-settings-space:--spacing(5)] [--glowyx-settings-min:--spacing(18)]",
};

const rowVariants: Record<Variant, string> = {
  plain: "",
  // A line only below a row that shows, so that a hidden one leaves none behind.
  card: "px-4 [[data-slot=settings-row]:not([hidden])~&]:border-border [[data-slot=settings-row]:not([hidden])~&]:border-t",
  separated:
    "[[data-slot=settings-row]:not([hidden])~&]:border-border [[data-slot=settings-row]:not([hidden])~&]:border-t",
};

/*
 * The columns: icon, text, control, arrow. The rows: label, description and error between two that
 * share what height is left, so that the text stands in the middle; then a control that has moved
 * below, and the details. A control takes half of the width at the most.
 */
const cells = cn(
  "grid grid-cols-[auto_minmax(0,1fr)_fit-content(50%)_auto] grid-rows-[1fr_auto_auto_auto_1fr] gap-0 py-(--glowyx-settings-space)",
  // The least height is that of the first five rows, so that details which open move nothing.
  "before:col-start-1 before:row-span-5 before:row-start-1 before:h-[calc(var(--glowyx-settings-min)-2*var(--glowyx-settings-space))]",
  "[&>[data-slot=field-error]]:col-start-2 [&>[data-slot=field-error]]:row-start-4 [&>[data-slot=field-error]]:mt-1",
);

/** Tells a row that is a link of what `id` says, which is read after its label. */
function useSayingFor(row: Row | null, id: string | undefined) {
  const tell = row?.link ? row.tell : undefined;
  useEffect(() => {
    if (id) return tell?.(id);
  }, [tell, id]);
}

/**
 * One setting: a Field with its label and description at one side and its control at the other. With
 * `href` or `onClick` the whole row is a link to more.
 */
export const SettingsRow = forwardRef<HTMLDivElement, SettingsRowProps>(function SettingsRow(
  {
    align = "center",
    href,
    onClick,
    name,
    disabled,
    invalid,
    validate,
    validationMode,
    validationDebounceTime,
    dirty,
    touched,
    actionsRef,
    className,
    children,
    ...props
  },
  ref,
) {
  const { variant, size } = useContext(ListContext);
  const id = useId();
  const [saying, setSaying] = useState<readonly string[]>([]);
  const tell = useCallback((each: string) => {
    setSaying((before) => [...before, each]);
    return () => setSaying((before) => before.filter((other) => other !== each));
  }, []);
  const isLink = href !== undefined || onClick !== undefined;
  const row = useMemo<Row>(
    () => ({
      link: isLink ? { href, onClick, disabled: disabled === true } : null,
      valueId: `${id}-value`,
      descriptionId: `${id}-description`,
      tell,
      saying,
    }),
    [isLink, href, onClick, disabled, id, tell, saying],
  );
  const inner = <RowContext.Provider value={row}>{children}</RowContext.Provider>;
  return (
    <div
      ref={ref}
      data-slot="settings-row"
      data-align={align}
      data-size={size}
      data-disabled={disabled ? "" : undefined}
      className={cn(
        // The container: whether the control moves below goes by the width of the row.
        "group/settings-row @container/settings-row w-full min-w-0",
        // A container has no width of its own: without this one, it is 0 wide in a parent that shrinks to fit.
        "[contain-intrinsic-inline-size:min(14rem,65vw)]",
        holdHiddenInputs,
        rowSizes[size],
        rowVariants[variant],
        isLink && "relative",
        className,
      )}
      {...props}
    >
      {isLink ? (
        <div data-slot="settings-row-link" className={cells}>
          {inner}
          <ChevronRightIcon
            aria-hidden="true"
            data-slot="settings-row-arrow"
            className={cn(
              "col-start-4 row-span-5 row-start-1 ms-2 size-4 self-center text-muted-foreground group-data-disabled/settings-row:opacity-50 rtl:rotate-180",
              variant === "card" && "-me-1",
            )}
          />
        </div>
      ) : (
        <Field
          name={name}
          disabled={disabled}
          invalid={invalid}
          validate={validate}
          validationMode={validationMode}
          validationDebounceTime={validationDebounceTime}
          dirty={dirty}
          touched={touched}
          actionsRef={actionsRef}
          className={cells}
        >
          {inner}
        </Field>
      )}
    </div>
  );
});

export type SettingsRowIconProps = PartProps<"span">;

/** A small picture before the label. It says nothing to a screen reader. */
export const SettingsRowIcon = forwardRef<HTMLElement, SettingsRowIconProps>(
  function SettingsRowIcon(props, ref) {
    return usePart(
      "span",
      "settings-row-icon",
      "col-start-1 row-span-5 row-start-1 me-3 flex size-9 shrink-0 items-center justify-center self-center rounded-md bg-muted text-muted-foreground group-data-[align=start]/settings-row:self-start group-data-[size=sm]/settings-row:size-7 group-data-[size=lg]/settings-row:size-11 [&>svg]:size-[45%]",
      props,
      ref,
      { "aria-hidden": true },
    );
  },
);

// As wide as its text: a thumb that scrolls the page beside it changes nothing.
const labelPlace =
  "col-start-2 row-start-2 min-w-0 max-w-full justify-self-start group-data-[size=lg]/settings-row:text-base wrap-break-word";

export type SettingsRowLabelProps = Omit<PartProps<"label">, "onClick"> &
  Pick<FieldLabelProps, "nativeLabel">;

/**
 * Names the setting, and works its control when it is pressed. In a row with `href` or `onClick` it
 * is the link or button itself; pass `render={<Link href="…" />}` for a router's link. For a control
 * that is a group, such as SegmentedControl, pass `nativeLabel={false} render={<span />}`.
 */
export const SettingsRowLabel = forwardRef<HTMLElement, SettingsRowLabelProps>(
  function SettingsRowLabel({ className, nativeLabel, ...props }, ref) {
    const row = useContext(RowContext);
    if (row?.link) {
      return <RowLink ref={ref} className={className} row={row} link={row.link} {...props} />;
    }
    return (
      <FieldLabel
        ref={ref as Ref<HTMLLabelElement>}
        nativeLabel={nativeLabel}
        className={cn(
          labelPlace,
          // Quiet and not faded: people still read which setting they can't change.
          "data-disabled:text-muted-foreground data-disabled:opacity-100",
          className,
        )}
        {...props}
      />
    );
  },
);

type RowLinkProps = PartProps<"label"> & { row: Row; link: NonNullable<Row["link"]> };

/** The label of a row that is one link. Its press area covers the row. */
const RowLink = forwardRef<HTMLElement, RowLinkProps>(function RowLink(
  { row, link: { href, onClick, disabled }, render, ...props },
  ref,
) {
  const { variant } = useContext(ListContext);
  const isAnchor = href !== undefined;
  const behaviour = isAnchor
    ? disabled
      ? { role: "link", "aria-disabled": true }
      : { href, onClick }
    : { type: "button", disabled, onClick };
  // First the value that is set now, such as "12", then what the setting is for.
  const said = [row.valueId, row.descriptionId].filter((id) => row.saying.includes(id)).join(" ");
  return usePart(
    (isAnchor ? "a" : "button") as "label",
    "settings-row-label",
    cn(
      labelClasses,
      labelPlace,
      // Not positioned, whatever is in it: the press area is as large as the row.
      "static wrap-anywhere text-start before:absolute before:inset-0 focus-visible:outline-hidden",
      "after:absolute after:transition-[background-color,box-shadow] after:duration-150 motion-reduce:after:transition-none",
      // Without a card, the fill is a little wider than the text. A shadow draws that part, because
      // a wider box would make a parent without padding scroll sideways.
      variant === "card"
        ? "after:inset-1 after:rounded-lg focus-visible:after:ring-(length:--glowyx-ring-width,3px) focus-visible:after:ring-ring"
        : "after:inset-x-0 after:inset-y-2.5 after:rounded-xs focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring focus-visible:after:outline-offset-8 focus-visible:after:outline-solid",
      disabled
        ? "cursor-(--glowyx-cursor-disabled,not-allowed) text-muted-foreground forced-colors:text-[GrayText]"
        : "cursor-(--glowyx-cursor-action,pointer) hover:after:bg-foreground/5 active:after:bg-foreground/10",
      !disabled &&
        variant !== "card" &&
        "after:shadow-foreground/5 hover:after:shadow-[0_0_0_0.5rem] active:after:shadow-foreground/10",
    ),
    // A router's link would still lead somewhere.
    { ...props, render: disabled && isAnchor ? undefined : render },
    ref,
    { ...behaviour, "aria-describedby": said || undefined },
  );
});

export type SettingsRowDescriptionProps = PartProps<"p">;

/** Says what the setting does. A screen reader reads it after the label. */
export const SettingsRowDescription = forwardRef<HTMLElement, SettingsRowDescriptionProps>(
  function SettingsRowDescription({ className, ...props }, ref) {
    const row = useContext(RowContext);
    const isLink = Boolean(row?.link);
    useSayingFor(row, row?.descriptionId);
    const place = "col-start-2 row-start-3 mt-0.5 min-w-0";
    if (isLink) {
      return (
        <RowText ref={ref} className={cn(place, className)} {...props} id={row?.descriptionId} />
      );
    }
    return (
      <FieldDescription
        ref={ref as Ref<HTMLParagraphElement>}
        className={cn(place, className)}
        {...props}
      />
    );
  },
);

const RowText = forwardRef<HTMLElement, PartProps<"p">>(function RowText(props, ref) {
  return usePart(
    "p",
    "settings-row-description",
    "wrap-break-word text-muted-foreground text-sm",
    props,
    ref,
  );
});

// Beside the text, over the rows of the text; or below it, in a row of its own at full width.
const controlPlace =
  "min-w-0 max-w-[calc(100%-var(--glowyx-settings-before))] self-center [justify-self:var(--glowyx-settings-side)] [grid-area:var(--glowyx-settings-place)] ms-(--glowyx-settings-before) mt-(--glowyx-settings-above) [--glowyx-settings-above:0px] [--glowyx-settings-before:--spacing(4)] [--glowyx-settings-place:1/3/6/4] [--glowyx-settings-side:end] group-data-[align=start]/settings-row:self-start";

const controlSides = {
  end: "",
  bottom:
    "[--glowyx-settings-above:--spacing(3)] [--glowyx-settings-before:0px] [--glowyx-settings-place:6/2/7/-1] [--glowyx-settings-side:stretch]",
  auto: cn(
    // A switch or a checkbox stays: below the text nobody would take the two for one.
    "@max-[24rem]/settings-row:not-has-[>:is([data-slot=switch],[data-slot=checkbox])]:[--glowyx-settings-above:--spacing(3)] @max-[24rem]/settings-row:not-has-[>:is([data-slot=switch],[data-slot=checkbox])]:[--glowyx-settings-before:0px] @max-[24rem]/settings-row:not-has-[>:is([data-slot=switch],[data-slot=checkbox])]:[--glowyx-settings-place:6/2/7/-1] @max-[24rem]/settings-row:not-has-[>:is([data-slot=switch],[data-slot=checkbox])]:[--glowyx-settings-side:stretch]",
    // Half of the row is too little for typing sooner than for choosing.
    "@max-[32rem]/settings-row:has-[>:is([data-slot=input],[data-slot=textarea],[data-slot=combobox-frame])]:[--glowyx-settings-above:--spacing(3)] @max-[32rem]/settings-row:has-[>:is([data-slot=input],[data-slot=textarea],[data-slot=combobox-frame])]:[--glowyx-settings-before:0px] @max-[32rem]/settings-row:has-[>:is([data-slot=input],[data-slot=textarea],[data-slot=combobox-frame])]:[--glowyx-settings-place:6/2/7/-1] @max-[32rem]/settings-row:has-[>:is([data-slot=input],[data-slot=textarea],[data-slot=combobox-frame])]:[--glowyx-settings-side:stretch]",
  ),
};

export interface SettingsRowControlOwnProps {
  /**
   * Where the control stands. `auto` moves it below the text in a narrow row, unless it is a switch
   * or a checkbox. `end` keeps it beside the text, for a short button; `bottom` puts it below in
   * every row, for something wide. Default `"auto"`.
   */
  side?: "auto" | "end" | "bottom" | undefined;
}

export type SettingsRowControlProps = SettingsRowControlOwnProps & PartProps<"div">;

/** Holds the control, or in a row that is a link, the value that is set now. */
export const SettingsRowControl = forwardRef<HTMLElement, SettingsRowControlProps>(
  function SettingsRowControl({ side = "auto", ...props }, ref) {
    const row = useContext(RowContext);
    const isLink = Boolean(row?.link);
    useSayingFor(row, row?.valueId);
    return usePart(
      "div",
      "settings-row-control",
      cn(
        controlPlace,
        controlSides[isLink && side === "auto" ? "end" : side],
        // These two are as wide as they are allowed to be. In :where, so that a class of theirs wins.
        "[:where(&)>:where([data-slot=number-field])]:max-w-36 @min-[24rem]/settings-row:[:where(&)>:where([data-slot=slider])]:min-w-40",
        isLink && "wrap-anywhere text-end text-muted-foreground text-sm",
      ),
      isLink ? { ...props, id: row?.valueId } : props,
      ref,
      { "data-side": side },
    );
  },
);

export interface SettingsRowDetailsOwnProps {
  /** Shows what is in it. Closed, it isn't in the page. Default `false`. */
  open?: boolean | undefined;
  /** What a screen reader hears when it opens. Default "More settings below." */
  openedLabel?: string | undefined;
}

export type SettingsRowDetailsProps = SettingsRowDetailsOwnProps & PartProps<"div">;

/**
 * More settings that belong to the row and open below it. Each control in here needs a `Field` of
 * its own, because the row's Field is taken.
 */
export const SettingsRowDetails = forwardRef<HTMLElement, SettingsRowDetailsProps>(
  function SettingsRowDetails(
    { open = false, openedLabel = "More settings below.", ...props },
    ref,
  ) {
    const wasOpen = useRef(open);
    const [opened, setOpened] = useState(false);
    useEffect(() => {
      if (wasOpen.current === open) return;
      wasOpen.current = open;
      setOpened(open);
    }, [open]);
    useEffect(() => {
      if (!opened) return;
      // Nobody should come across the message later.
      const timer = setTimeout(() => setOpened(false), 5000);
      return () => clearTimeout(timer);
    }, [opened]);

    const body = usePart(
      "div",
      "settings-row-details",
      "flex min-w-0 flex-col gap-4 pt-4",
      props,
      ref,
    );
    return (
      <div data-slot="settings-row-more" className="relative col-start-2 col-end-[-1] row-start-7">
        <span role="status" data-slot="settings-row-status" className="sr-only">
          {opened ? openedLabel : ""}
        </span>
        <Collapsible open={open}>
          <CollapsibleContent>{body}</CollapsibleContent>
        </Collapsible>
      </div>
    );
  },
);
