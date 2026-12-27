"use client";

import { cn } from "cn";
import { SlidersHorizontal } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Button } from "../ui/button.js";
import { OverflowList } from "../ui/overflow-list.js";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover.js";
import { SegmentedControl, SegmentedControlItem } from "../ui/segmented-control.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select.js";
import { Switch } from "../ui/switch.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

export interface ChartOption {
  id: string;
  label: string;
  /** A period is a list to open, a choice a row of segments or a list, a toggle a switch, a view a row of segments. */
  kind: "period" | "choice" | "toggle" | "view";
  choices?: readonly ChartOptionChoice[] | undefined;
  /** The lowest gives way first in a narrow place. Default 0. */
  priority?: number | undefined;
}

export interface ChartOptionChoice {
  value: string;
  label: string;
  icon?: ReactNode | undefined;
  /** Why it can't be chosen now, as a sentence. Default it can. */
  disabled?: string | undefined;
}

export type ChartOptionsValue = Record<string, string | boolean>;

export interface ChartOptionsLabels {
  /** The name of the row. Default "Options of Sales", or "Chart options" without a `label`. */
  group: (chart: string | undefined) => string;
  /** The button that holds what has no room. Default "Options" or "Options, 2 changed". */
  more: (changed: number, written: string) => string;
  /** Default "Back to normal". */
  reset: string;
}

export interface ChartOptionsOwnProps {
  options: readonly ChartOption[];
  /** The chosen values, by the id of their option. With it they change only through this prop. Default its own. */
  value?: ChartOptionsValue | undefined;
  /** The values to begin with. Default `defaults`. */
  defaultValue?: ChartOptionsValue | undefined;
  /** Every value, and the id of the option that changed, or null after "Back to normal". Default none. */
  onValueChange?: ((value: ChartOptionsValue, details: { id: string | null }) => void) | undefined;
  /** What "changed" and "Back to normal" go by. Default `defaultValue`, else the first choice of each. */
  defaults?: ChartOptionsValue | undefined;
  /** The chart's name, for the name of the row. Default none. */
  label?: string | undefined;
  /** Default "md". */
  size?: "sm" | "md" | undefined;
  /** Default false. */
  disabled?: boolean | undefined;
  /** The language of the count. Default the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words it writes, for another language. Default English. */
  labels?: Partial<ChartOptionsLabels> | undefined;
}
export type ChartOptionsProps = ChartOptionsOwnProps &
  Omit<PartProps<"div">, "children" | "defaultValue">;

const english: ChartOptionsLabels = {
  group: (chart) => (chart ? `Options of ${chart}` : "Chart options"),
  more: (changed, written) => (changed ? `Options, ${written} changed` : "Options"),
  reset: "Back to normal",
};

/** What an option has when nobody said: off, or its first choice that can be taken. */
const first = (option: ChartOption) =>
  option.kind === "toggle"
    ? false
    : ((option.choices?.find((choice) => !choice.disabled) ?? option.choices?.[0])?.value ?? "");

const all = (options: readonly ChartOption[], given: ChartOptionsValue | undefined) =>
  Object.fromEntries(options.map((option) => [option.id, given?.[option.id] ?? first(option)]));

/** One option: its name and its control. */
function Control({
  option,
  value,
  size,
  disabled,
  onChange,
}: {
  option: ChartOption;
  value: string | boolean;
  size: "sm" | "md";
  disabled: boolean;
  onChange: (value: string | boolean) => void;
}) {
  const id = useId();
  const name = `${id}name`;
  const choices = option.choices ?? [];
  const reasons = [...new Set(choices.flatMap((choice) => choice.disabled ?? []))];
  const Name = option.kind === "toggle" ? "label" : "span";
  const segments = option.kind === "view" || (option.kind === "choice" && choices.length <= 3);
  const shown = (choice: ChartOptionChoice) => (
    <>
      {choice.icon ? (
        <span
          data-slot="chart-options-icon"
          aria-hidden="true"
          className="flex shrink-0 [&_svg]:size-4"
        >
          {choice.icon}
        </span>
      ) : null}
      <bdi data-slot="chart-options-choice">{choice.label}</bdi>
    </>
  );
  return (
    <div
      data-slot="chart-options-control"
      data-option={option.id}
      className="flex min-w-0 flex-wrap items-center gap-1.5"
    >
      <Name
        id={name}
        htmlFor={option.kind === "toggle" ? `${id}switch` : undefined}
        data-slot="chart-options-name"
        className="text-muted-foreground"
      >
        <bdi data-slot="chart-options-name-text">{option.label}</bdi>
      </Name>
      {option.kind === "toggle" ? (
        <Switch
          id={`${id}switch`}
          aria-labelledby={name}
          checked={value === true}
          disabled={disabled}
          onCheckedChange={onChange}
        />
      ) : segments ? (
        <SegmentedControl<string>
          aria-labelledby={name}
          aria-describedby={reasons.length ? `${id}why` : undefined}
          size={size}
          disabled={disabled}
          value={value as string}
          onValueChange={onChange}
          className="flex-wrap"
        >
          {choices.map((choice) => (
            <SegmentedControlItem
              key={choice.value}
              value={choice.value}
              disabled={choice.disabled !== undefined}
            >
              {shown(choice)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      ) : (
        <Select<string>
          items={choices.map(({ value, label }) => ({ value, label }))}
          value={value as string}
          disabled={disabled}
          onValueChange={(next) => {
            if (next !== null) onChange(next);
          }}
        >
          <SelectTrigger size={size} aria-labelledby={name} className="w-auto">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {choices.map((choice) => (
              <SelectItem
                key={choice.value}
                value={choice.value}
                disabled={choice.disabled !== undefined}
              >
                <span
                  data-slot="chart-options-item"
                  className="flex flex-wrap items-center gap-x-2"
                >
                  {shown(choice)}
                  {choice.disabled ? (
                    <span
                      data-slot="chart-options-why"
                      className="whitespace-normal text-muted-foreground text-xs"
                    >
                      {choice.disabled}
                    </span>
                  ) : null}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {segments && reasons.length ? (
        <span
          id={`${id}why`}
          data-slot="chart-options-why"
          className="text-muted-foreground text-xs"
        >
          {reasons.map((reason) => (
            <bdi key={reason} data-slot="chart-options-reason" className="block">
              {reason}
            </bdi>
          ))}
        </span>
      ) : null}
    </div>
  );
}

/** What the popup holds. The focus stays in the popup when only its control goes, else it goes back to the row. */
function Held({
  back,
  ids,
  children,
}: {
  back: RefObject<HTMLElement | null>;
  ids: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useFocusHandover(box, ids, () =>
    box.current?.closest<HTMLElement>('[data-slot="popover-content"]'),
  );
  useBrowserLayoutEffect(
    () => () => {
      // Perhaps in the open list of a select, which stands outside of the popup.
      const focused = document.activeElement;
      queueMicrotask(() => {
        const { activeElement, body } = document;
        if (activeElement === body && !focused?.isConnected) back.current?.focus();
      });
    },
    [back],
  );
  return (
    <div ref={box} data-slot="chart-options-folded" className="flex flex-col items-start gap-3">
      {children}
    </div>
  );
}

const RESET = { id: "", label: "", kind: "toggle" } as const satisfies ChartOption;

const Options = forwardRef<HTMLElement, ChartOptionsProps>(function ChartOptions(
  {
    options,
    value,
    defaultValue,
    onValueChange,
    defaults,
    label,
    size = "md",
    disabled = false,
    locale: given,
    labels: own,
    className,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const words = { ...english, ...own } as ChartOptionsLabels;
  const [kept, setKept] = useState<ChartOptionsValue>(() => defaultValue ?? defaults ?? {});
  const current = all(options, value ?? kept);
  const normal = all(options, defaults ?? defaultValue);
  const changed = options.filter((option) => current[option.id] !== normal[option.id]).length;
  const written = new Intl.NumberFormat(locale).format(changed);
  const root = useRef<HTMLDivElement | null>(null);
  const set = (changes: ChartOptionsValue, id: string | null) => {
    // With the values of options that aren't offered just now.
    const next = { ...(value ?? kept), ...current, ...changes };
    if (value === undefined) setKept(next);
    onValueChange?.(next, { id });
  };
  const control = (option: ChartOption) =>
    option === RESET ? (
      <Button
        data-slot="chart-options-reset"
        variant="ghost"
        size="sm"
        focusableWhenDisabled
        disabled={disabled || changed === 0}
        onClick={() => set(normal, null)}
      >
        {words.reset}
      </Button>
    ) : (
      <Control
        option={option}
        value={current[option.id] as string | boolean}
        size={size}
        disabled={disabled}
        onChange={(next) => {
          if (next !== current[option.id]) set({ [option.id]: next }, option.id);
        }}
      />
    );
  const element = usePart(
    "div",
    "chart-options",
    cn("min-w-0 text-foreground text-sm print:hidden", className),
    {
      ...props,
      children: (
        <OverflowList
          items={[...options, RESET]}
          getKey={(option) => option.id}
          getPriority={(option) =>
            option === RESET ? -Infinity : ((option as ChartOption).priority ?? 0)
          }
          min={0}
          gap={3}
          more={(hidden) => (
            <Popover>
              <PopoverTrigger
                render={<Button variant="outline" size={size === "sm" ? "sm" : "default"} />}
              >
                <SlidersHorizontal aria-hidden="true" />
                <span data-slot="chart-options-more" suppressHydrationWarning>
                  {words.more(changed, written)}
                </span>
              </PopoverTrigger>
              <PopoverContent align="end" aria-label={words.group(label)}>
                <Held back={root} ids={hidden.map((option) => option.id).join()}>
                  {hidden.map((option) => (
                    <div key={option.id} data-slot="chart-options-row">
                      {control(option)}
                    </div>
                  ))}
                </Held>
              </PopoverContent>
            </Popover>
          )}
        >
          {control}
        </OverflowList>
      ),
    },
    (node: HTMLElement | null) => {
      root.current = node as HTMLDivElement | null;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    { role: "group", "aria-label": words.group(label), tabIndex: -1 },
  );
  return element;
});
/**
 * The row above a chart: the period, by day or week, compared with what, and drawn how. It changes no data: it hands
 * the choice to your app. What has no room folds into one button.
 */
export const ChartOptions = Options;
