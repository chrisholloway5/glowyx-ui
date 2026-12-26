"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useId,
  useState,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { colorName, contrastRatio, convertColor, parseColor } from "../../lib/color-math.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

/** What a swatch shows in place of one plain colour. */
interface SwatchFill {
  /** Two colours or more, side by side, for something in two tones. */
  split?: readonly string[] | undefined;
  /** The address of a picture, for fabric or wood. It fills the swatch. */
  image?: string | undefined;
}

export interface ColorSwatchPickerColor extends SwatchFill {
  /** The colour, in any form CSS knows. With `split` or `image` it may be a name of your own. */
  value: string;
  /** What the colour is called. Without it the swatch gets plain words, such as "dark blue". */
  name?: string | undefined;
  /** Can't be chosen. */
  disabled?: boolean | undefined;
  /** Sold out, say: it has a line through it and says so, but can still be chosen. */
  unavailable?: boolean | undefined;
}

export interface ColorSwatchPickerGroup {
  /** The heading over its colours. */
  label: string;
  colors: readonly ColorSwatchPickerColor[];
}

type Shape = "circle" | "square" | "bar";
type Size = "sm" | "md" | "lg";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/** In development, says once for each colour that it has no name. */
function warnOfNoName(value: string, words: string) {
  try {
    if (warned.has(value) || process.env.NODE_ENV === "production") return;
  } catch {
    // Without a bundler there is no `process`, and nobody is developing.
    return;
  }
  warned.add(value);
  console.warn(
    `Glowyx UI: ColorSwatchPicker has no name for "${value}" and calls it "${words}". Give it one that people know.`,
  );
}

/** A colour in words. One that only the page knows, such as `var(--primary)`, stays as it is written. */
function wordsFor(value: string): string {
  const color = parseColor(value);
  return color ? colorName(color) : value;
}

const white = { space: "rgb", r: 255, g: 255, b: 255, alpha: 1 } as const;
const black = { space: "rgb", r: 0, g: 0, b: 0, alpha: 1 } as const;

/** What a colour is drawn on: paper, with grey squares that show how far one sees through. */
const chequers = "repeating-conic-gradient(#fff 0 25%, #ccc 0 50%) 0 0 / 0.5rem 0.5rem";

/** The styles of a swatch. `plain` says that we know its colour, so that a tick can stand right on it. */
function paint(value: string, { split, image }: SwatchFill): { style: object; plain: boolean } {
  const color = split || image ? null : parseColor(value);
  if (!color) {
    const bands = split?.map(
      (one, index) =>
        `${one} ${(index / split.length) * 100}% ${((index + 1) / split.length) * 100}%`,
    );
    return {
      plain: false,
      style: {
        background: image
          ? `center / cover url(${JSON.stringify(image)})`
          : bands
            ? `linear-gradient(135deg, ${bands.join(", ")})`
            : value,
        // These stand out from a light page and from a dark one.
        "--swatch-line": "var(--input)",
        "--swatch-ink": "var(--foreground)",
        "--swatch-halo": "var(--background)",
      },
    };
  }

  // As it looks on the white of its ground.
  const { r, g, b, alpha } = convertColor(color, "rgb");
  const seen = (channel: number) => channel * alpha + 255 * (1 - alpha);
  const shown = { space: "rgb", r: seen(r), g: seen(g), b: seen(b), alpha: 1 } as const;
  const isLight = contrastRatio(black, shown) > contrastRatio(white, shown);
  // The page it could vanish on, and the end that its edge goes towards: as far as it takes to be
  // seen there. In the middle a hairline is enough.
  const page = isLight ? white : black;
  const end = isLight ? 0 : 255;
  let share = 0.15;
  const edge = (channel: number) => channel * (1 - share) + end * share;
  while (
    share < 0.6 &&
    contrastRatio(page, { ...shown, r: edge(shown.r), g: edge(shown.g), b: edge(shown.b) }) < 3.3
  )
    share += 0.05;

  return {
    plain: true,
    style: {
      background: alpha < 1 ? `linear-gradient(${value}, ${value}), ${chequers}` : value,
      "--swatch-line": `rgb(${end} ${end} ${end} / ${Math.round(share * 100)}%)`,
      "--swatch-ink": isLight ? "#000" : "#fff",
      "--swatch-halo": "transparent",
    },
  };
}

/** From corner to corner, with a halo where the colours under it aren't known. */
const slash = (ink: string) =>
  `linear-gradient(to bottom right, transparent calc(50% - 2px), var(--swatch-halo) 0 calc(50% - 1px), ${ink} 0 calc(50% + 1px), var(--swatch-halo) 0 calc(50% + 2px), transparent 0)`;

const faceClasses =
  "relative flex shrink-0 items-center justify-center inset-ring inset-ring-(color:--swatch-line) [print-color-adjust:exact] forced-color-adjust-none";
const square =
  "rounded-(--glowyx-color-swatch-picker-radius,var(--glowyx-radius-mark,min(calc(var(--radius)/3),0.375rem)))";
const heights = { sm: "h-6", md: "h-8", lg: "h-10" };
const widths = { sm: "w-6", md: "w-8", lg: "w-10" };
const widest = { sm: "max-w-6", md: "max-w-8", lg: "max-w-10" };
/** The same in numbers, for the tracks of a grid; and with a name under each. */
const tracks = { sm: "1.5rem", md: "2rem", lg: "2.5rem" };
const namedTracks = { sm: "3.5rem", md: "4rem", lg: "5rem" };
const namedWidths = { sm: "w-14", md: "w-16", lg: "w-20" };
const ticks = { sm: "[&_svg]:size-3.5", md: "[&_svg]:size-4", lg: "[&_svg]:size-5" };

export interface ColorSwatchOwnProps extends SwatchFill {
  /** The colour, in any form CSS knows. */
  color?: string | undefined;
  /** What it is called. Default: plain words, such as "dark blue". `""` where a text beside it says it. */
  name?: string | undefined;
  /** 24, 32 or 40px. Default `"md"`. */
  size?: Size | undefined;
  /** Default `"circle"`. */
  shape?: "circle" | "square" | undefined;
}

export type ColorSwatchProps = Omit<PartProps<"span">, "children" | "color"> & ColorSwatchOwnProps;

/** Shows one colour, two tones or a pattern. A screen reader reads it as a picture with its name. */
export const ColorSwatch = forwardRef<HTMLSpanElement, ColorSwatchProps>(function ColorSwatch(
  { color, name, size = "md", shape = "circle", split, image, style, ...props },
  ref,
) {
  const value = color ?? "transparent";
  const words = name ?? (split ?? [value]).map(wordsFor).join(", ");
  return usePart(
    "span",
    "color-swatch",
    cn(
      faceClasses,
      "inline-flex align-middle",
      heights[size],
      widths[size],
      shape === "circle" ? "rounded-full" : square,
    ),
    { ...props, style: { ...paint(value, { split, image }).style, ...style } },
    ref as ForwardedRef<HTMLElement>,
    words === "" ? { "aria-hidden": true } : { role: "img", "aria-label": words },
  );
});

export interface ColorSwatchPickerLook {
  /** The colours to choose from, or groups of them with a heading each. */
  colors: readonly ColorSwatchPickerColor[] | readonly ColorSwatchPickerGroup[];
  /** Circles, squares with small corners, or one joined strip. Default `"circle"`. */
  shape?: Shape | undefined;
  /** 24, 32 or 40px. Default `"md"`. */
  size?: Size | undefined;
  /** How many stand in a row. The up and down arrows then go by rows. Default: as many as fit. */
  columns?: number | undefined;
  /** Writes its name under each swatch. Otherwise one line below names the chosen one. Default `false`. */
  showName?: boolean | undefined;
  /** What an unavailable colour says after its name. Default `"unavailable"`. */
  unavailableLabel?: string | undefined;
  /** The name of the swatch for no colour. Default `"None"`. */
  noneLabel?: string | undefined;
  /** Holds the form back until a colour is chosen. Default `false`. */
  required?: boolean | undefined;
  /** Shows the choice and lets nobody change it. Default `false`. */
  readOnly?: boolean | undefined;
}

interface OneColor<Chosen> {
  multiple?: false | undefined;
  /** The chosen colour, as its `value` is written. `null` is none. */
  value?: string | null | undefined;
  /** The colour at the start, and after a form's reset. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Runs with the colour somebody chose. */
  onValueChange?: ((value: Chosen, details: BaseRadioGroup.ChangeEventDetails) => void) | undefined;
}

export type ColorSwatchPickerChoice =
  | (OneColor<string> & {
      /** Begins with a swatch for no colour, whose value is `null`. Default `false`. */
      allowNone?: false | undefined;
    })
  | (OneColor<string | null> & { allowNone: true })
  | {
      /** Lets people choose several. The value is then an array. Default `false`. */
      multiple: true;
      allowNone?: false | undefined;
      value?: readonly string[] | undefined;
      defaultValue?: readonly string[] | undefined;
      onValueChange?:
        | ((value: string[], details: BaseCheckboxGroup.ChangeEventDetails) => void)
        | undefined;
    };

export type ColorSwatchPickerProps = Omit<
  BaseRadioGroup.Props<string | null>,
  "value" | "defaultValue" | "onValueChange" | "children" | "render" | "className" | "style"
> & { className?: string | undefined; style?: CSSProperties | undefined } & ColorSwatchPickerLook &
  ColorSwatchPickerChoice;

type Value = string | null | readonly string[];

const sameValue = (a: Value, b: Value) =>
  a === b ||
  (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x) => b.includes(x)));

/** One place in the picker. Its `value` is `null` for no colour. */
interface Cell extends SwatchFill {
  value: string | null;
  name: string;
  disabled?: boolean | undefined;
  unavailable?: boolean | undefined;
}

interface Section {
  label?: string | undefined;
  cells: Cell[];
}

function sectionsOf(
  colors: ColorSwatchPickerLook["colors"],
  none: Cell | null,
  unavailableLabel: string,
): Section[] {
  const toCell = (color: ColorSwatchPickerColor): Cell => {
    let { name } = color;
    if (!name) {
      name = (color.split ?? [color.value]).map(wordsFor).join(", ");
      warnOfNoName(color.value, name);
    }
    return { ...color, name: color.unavailable ? `${name} (${unavailableLabel})` : name };
  };
  const groups = colors.filter((entry) => "colors" in entry);
  if (groups.length > 0) {
    const sections = groups.map(({ label, colors }) => ({ label, cells: colors.map(toCell) }));
    return none ? [{ cells: [none] }, ...sections] : sections;
  }
  const cells = (colors as readonly ColorSwatchPickerColor[]).map(toCell);
  return [{ cells: none ? [none, ...cells] : cells }];
}

/** The rows as they are drawn. Without `columns` nobody knows them, and there are none. */
function rowsOf(sections: Section[], columns: number | undefined): number[][] {
  if (!columns) return [];
  const rows: number[][] = [];
  let first = 0;
  for (const { cells } of sections) {
    for (let start = 0; start < cells.length; start += columns)
      rows.push(cells.slice(start, start + columns).map((_, index) => first + start + index));
    first += cells.length;
  }
  return rows;
}

/** Where an arrow leads from the swatch at `from`: past those that can't be chosen, and round at the end. */
function follow(
  from: number,
  key: string,
  items: HTMLElement[],
  rows: number[][],
  rightToLeft: boolean,
): HTMLElement | undefined {
  const vertical = key === "ArrowUp" || key === "ArrowDown";
  const forward = key === "ArrowDown" || key === (rightToLeft ? "ArrowLeft" : "ArrowRight");
  const row = vertical ? rows.findIndex((cells) => cells.includes(from)) : -1;
  const count = row < 0 ? items.length : rows.length;
  const start = row < 0 ? from : row;
  for (let step = 1; step < count; step++) {
    const place = (start + (forward ? step : count - step)) % count;
    const cells = rows[place] ?? [];
    const index =
      row < 0 ? place : cells[Math.min(rows[row]?.indexOf(from) ?? 0, cells.length - 1)];
    const item = items[index ?? -1];
    if (item && !item.hasAttribute("data-disabled")) return item;
  }
  return undefined;
}

type GroupKeyEvent = KeyboardEvent<HTMLDivElement> & { preventBaseUIHandler?: () => void };

const isArrow = ({ key, ctrlKey, altKey, metaKey, shiftKey }: GroupKeyEvent) =>
  key.startsWith("Arrow") && !(ctrlKey || altKey || metaKey || shiftKey);

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** What a swatch looks like, in the control that is `group/swatch`. */
function Face({
  cell,
  chosen,
  shape,
  size,
  corners,
}: {
  cell: Cell;
  chosen: boolean;
  shape: Shape;
  size: Size;
  corners: string;
}) {
  const { value, unavailable } = cell;
  const { style, plain } =
    value === null
      ? {
          plain: false,
          style: {
            background: "var(--background)",
            "--swatch-line": "var(--input)",
            "--swatch-halo": "transparent",
          },
        }
      : paint(value, cell);
  const line = value === null ? "var(--destructive)" : unavailable ? "var(--swatch-ink)" : null;
  return (
    <span
      aria-hidden="true"
      data-slot="color-swatch-picker-face"
      style={style}
      className={cn(
        faceClasses,
        "w-full transition-shadow duration-150 motion-reduce:transition-none",
        heights[size],
        shape !== "bar" && widest[size],
        corners,
        "ring-offset-background [@media(hover:hover)]:group-[&:hover:not([data-disabled],[data-readonly])]/swatch:ring-1 [@media(hover:hover)]:group-[&:hover:not([data-disabled],[data-readonly])]/swatch:ring-offset-[length:var(--glowyx-ring-offset,2px)] ring-foreground/60",
        chosen && "ring-2! ring-primary ring-offset-2! forced-colors:ring-[Highlight]",
        // Around the ring of the chosen one, which stays: the two would look alike in one place.
        "group-focus-visible/swatch:outline-(length:--glowyx-ring-width,3px) group-focus-visible/swatch:outline-ring group-focus-visible/swatch:outline-solid forced-colors:group-focus-visible/swatch:outline-[CanvasText]",
        chosen ? "outline-offset-[5px]" : "outline-offset-2",
      )}
    >
      {line && (
        <span
          data-slot="color-swatch-picker-line"
          className="absolute inset-0 rounded-[inherit]"
          style={{ background: slash(line) }}
        />
      )}
      {chosen && (
        <span
          data-slot="color-swatch-picker-tick"
          className={cn(
            "relative flex items-center justify-center rounded-full",
            ticks[size],
            plain && !line
              ? "text-(--swatch-ink)"
              : // On a pattern or a line it brings its own ground.
                "bg-background text-foreground",
          )}
        >
          <CheckIcon strokeWidth={3} />
        </span>
      )}
    </span>
  );
}

const Picker = forwardRef<HTMLDivElement, ColorSwatchPickerProps>(function ColorSwatchPicker(
  {
    colors,
    multiple = false,
    value,
    defaultValue = multiple ? [] : null,
    onValueChange,
    shape = "circle",
    size = "md",
    columns,
    showName: showNames = false,
    allowNone = false,
    noneLabel = "None",
    unavailableLabel = "unavailable",
    name,
    form,
    required,
    readOnly,
    inputRef,
    className,
    onKeyDown,
    onKeyDownCapture,
    ...props
  },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  const [current, setCurrent] = useResetValue<Value>(key, value, defaultValue, sameValue);
  // The swatch that a mouse or the keys are at, to say its name before it is chosen.
  const [pointed, setPointed] = useState<string | null>(null);
  const id = useId();

  const isBar = shape === "bar";
  const showName = showNames && !isBar;
  const none: Cell | null = allowNone && !multiple ? { value: null, name: noneLabel } : null;
  const sections = sectionsOf(colors, none, unavailableLabel);
  const cells = sections.flatMap((section) => section.cells);
  const isChosen = (cell: Cell) =>
    Array.isArray(current)
      ? current.includes(cell.value)
      : current === cell.value && (cell.value !== null || none !== null);
  const chosen = cells.filter(isChosen);
  const first = cells.find((cell) => !cell.disabled);

  const change = (next: Value, details: BaseRadioGroup.ChangeEventDetails) => {
    (onValueChange as ((value: Value, details: unknown) => void) | undefined)?.(next, details);
    if (!details.isCanceled) setCurrent(next);
  };

  const drawCell = (cell: Cell, index: number, { cells }: Section) => {
    const perRow = columns ?? cells.length;
    const itemProps = {
      "aria-label": cell.name,
      "data-slot": "color-swatch-picker-item",
      disabled: cell.disabled,
      className: cn(
        "group/swatch relative flex min-w-0 cursor-(--glowyx-cursor-action,pointer) flex-col items-center gap-1.5 focus-visible:z-20 focus-visible:outline-hidden data-checked:z-10",
        // Forced colours draw the outline round the colour instead.
        "forced-colors:focus-visible:outline-none",
        columns || isBar ? "w-full" : showName ? namedWidths[size] : widths[size],
        "data-readonly:cursor-default data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
      ),
      onPointerEnter: (event: { pointerType: string }) => {
        if (event.pointerType !== "touch") setPointed(cell.name);
      },
      onPointerLeave: () => setPointed(null),
      onFocus: (event: { currentTarget: Element }) => {
        if (event.currentTarget.matches(":focus-visible")) setPointed(cell.name);
      },
      onBlur: () => setPointed(null),
      children: (
        <>
          <Face
            cell={cell}
            chosen={isChosen(cell)}
            shape={shape}
            size={size}
            corners={cn(
              shape === "circle" && "rounded-full",
              shape === "square" && square,
              isBar &&
                index % perRow === 0 &&
                "rounded-s-(--glowyx-color-swatch-picker-radius,--theme(--radius-md))",
              isBar &&
                (index % perRow === perRow - 1 || index === cells.length - 1) &&
                "rounded-e-(--glowyx-color-swatch-picker-radius,--theme(--radius-md))",
            )}
          />
          {showName && (
            <span
              data-slot="color-swatch-picker-name"
              className="max-w-full wrap-break-word hyphens-auto text-center text-foreground text-xs/tight"
            >
              {cell.name}
            </span>
          )}
        </>
      ),
    };
    const place = cell.value ?? "\0none";
    if (cell.value !== null && multiple) {
      // One chosen colour is enough, so only the first asks for it, and only while there is none.
      const isFirst = cell === first;
      const asks = required && chosen.length === 0 && isFirst;
      return (
        <BaseCheckbox.Root
          key={place}
          {...itemProps}
          value={cell.value}
          name={name}
          form={form}
          readOnly={readOnly}
          required={asks}
          aria-required={false}
          inputRef={isFirst ? inputRef : undefined}
        />
      );
    }
    return (
      // In a Field, Base UI gives every radio the Field's own label and id. This one keeps them to
      // the group.
      <BaseField.Root key={place} render={contentsOnly}>
        <BaseRadio.Root {...itemProps} value={cell.value} />
      </BaseField.Root>
    );
  };

  const track = (showName ? namedTracks : tracks)[size];
  const rootProps = {
    ...props,
    ref,
    "data-slot": "color-swatch-picker",
    className: mergeClassName(
      cn(
        // It holds the hidden inputs of its swatches, and the order in which they lie over each other.
        "relative isolate flex min-w-0 flex-col gap-2 rounded-md",
        "outline-offset-8 outline-destructive data-invalid:outline-2 aria-invalid:outline-2 forced-colors:data-invalid:outline-dashed forced-colors:aria-invalid:outline-dashed",
      ),
      className,
    ),
    // The arrows are ours, as Base UI knows no rows. This tells it not to choose on focus either.
    onKeyDownCapture: (event: GroupKeyEvent) => {
      onKeyDownCapture?.(event as Parameters<typeof onKeyDownCapture>[0]);
      if (isArrow(event)) event.preventBaseUIHandler?.();
    },
    onKeyDown: (event: GroupKeyEvent) => {
      onKeyDown?.(event as Parameters<typeof onKeyDown>[0]);
      if (!isArrow(event)) return;
      event.preventBaseUIHandler?.();
      if (event.defaultPrevented) return;
      const root = event.currentTarget;
      const items = [...root.querySelectorAll<HTMLElement>("[data-slot=color-swatch-picker-item]")];
      const from = items.indexOf(event.target as HTMLElement);
      if (from < 0) return;
      event.preventDefault();
      const rightToLeft = getComputedStyle(root).direction === "rtl";
      const item = follow(from, event.key, items, rowsOf(sections, columns), rightToLeft);
      item?.focus();
      // In a radio group the one that gets the focus is chosen.
      if (!multiple) item?.click();
    },
    children: (
      <>
        {sections.map((section, number) => {
          const label = section.label === undefined ? undefined : `${id}-${number}`;
          const cells = (
            <div
              data-slot="color-swatch-picker-colors"
              className={cn(
                isBar || columns ? "grid" : "flex flex-wrap",
                isBar
                  ? "gap-y-(--glowyx-color-swatch-picker-gap,--spacing(2.5))"
                  : showName
                    ? "gap-x-(--glowyx-color-swatch-picker-gap,--spacing(2)) gap-y-(--glowyx-color-swatch-picker-gap,--spacing(3))"
                    : "gap-(--glowyx-color-swatch-picker-gap,--spacing(2.5))",
              )}
              style={
                isBar || columns
                  ? {
                      gridTemplateColumns: `repeat(${columns ?? section.cells.length}, minmax(1.5rem, ${track}))`,
                    }
                  : undefined
              }
            >
              {section.cells.map((cell, index) => drawCell(cell, index, section))}
            </div>
          );
          if (!label) return <Fragment key="colors">{cells}</Fragment>;
          return (
            // biome-ignore lint/a11y/useSemanticElements: a fieldset can't stand in for a group in a group of radios
            <div
              key={section.label}
              role="group"
              aria-labelledby={label}
              data-slot="color-swatch-picker-group"
              className="flex flex-col gap-2 not-first:mt-2"
            >
              <span
                id={label}
                data-slot="color-swatch-picker-label"
                className="font-medium text-muted-foreground text-xs"
              >
                {section.label}
              </span>
              {cells}
            </div>
          );
        })}
        {!showName && (
          // For people who don't tell the colours apart. A screen reader has the names already.
          <span
            aria-hidden="true"
            data-slot="color-swatch-picker-value"
            className="min-h-5 wrap-break-word text-muted-foreground text-sm"
          >
            {pointed ?? chosen.map((cell) => cell.name).join(", ")}
          </span>
        )}
      </>
    ),
  };

  if (multiple)
    return (
      <BaseCheckboxGroup
        {...(rootProps as BaseCheckboxGroup.Props)}
        value={current as string[]}
        onValueChange={change}
      />
    );
  return (
    <BaseRadioGroup
      {...(rootProps as BaseRadioGroup.Props<string | null>)}
      name={name}
      form={form}
      required={required}
      readOnly={readOnly}
      inputRef={inputRef}
      value={current as string | null}
      onValueChange={change}
    />
  );
});

// forwardRef loses that `multiple` and `allowNone` decide what onValueChange is given.
/**
 * Picks one colour from a set, or several. A radio group underneath, or checkboxes with `multiple`:
 * name it with a FieldLabel or an `aria-label`. When its form resets, it goes back to `defaultValue`.
 */
export const ColorSwatchPicker = Picker as (
  props: ColorSwatchPickerProps & RefAttributes<HTMLDivElement>,
) => ReactElement;
