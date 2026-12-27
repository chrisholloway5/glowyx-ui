"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useId,
  useRef,
} from "react";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";

export interface InheritedValue<T> {
  /** Whether it has a value of its own. */
  own: boolean;
  value: T;
}

export interface InheritedAbove<T> {
  value: T;
  /** Who sets it above, such as "Company". */
  from: string;
  /** Where it is changed there. */
  href?: string | undefined;
  /** Every level, the highest first. A `value` of `null` is one that sets nothing. */
  chain?: readonly { from: string; value: T | null }[] | undefined;
}

export interface InheritedSettingLabels {
  same: (from: string, value: ReactNode) => ReactNode;
  setOwn: string;
  own: string;
  back: (from: string) => string;
  aboveNow: (from: string, value: ReactNode) => ReactNode;
  /** The description of the control. */
  described: (from: string) => string;
  chain: string;
  notSet: string;
}

const defaultLabels: InheritedSettingLabels = {
  same: (from, value) => (
    <>
      Same as {from}: {value}
    </>
  ),
  setOwn: "Set our own",
  own: "Own value",
  back: (from) => `Back to ${from}'s`,
  aboveNow: (from, value) => (
    <>
      {from} now has {value}
    </>
  ),
  described: (from) => `Own value, not that of ${from}`,
  chain: "Where it comes from",
  notSet: "not set",
};

export interface InheritedSettingOwnProps<T> {
  /** The setting, when you keep it yourself. */
  value?: InheritedValue<T> | undefined;
  /** The setting at first. Default: that of above. */
  defaultValue?: InheritedValue<T> | undefined;
  /** Runs when somebody sets an own value, changes it or goes back. */
  onValueChange?: ((next: InheritedValue<T>) => void) | undefined;
  /** What counts without an own value. */
  above: InheritedAbove<T>;
  /** Writes a value for people. */
  format: (value: T) => ReactNode;
  /** Draws the control, only while there is an own value. */
  children: (props: {
    value: T;
    onValueChange: (value: T) => void;
    disabled: boolean;
  }) => ReactNode;
  /** Why no own value is possible. Default none. */
  locked?: ReactNode | undefined;
  /** Posts "" while inherited, else the value as text. Default none. */
  name?: string | undefined;
  /** Writes a value for the form. Default `String`, and JSON for an object. */
  serialize?: ((value: T) => string) | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Takes the buttons and the control out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<InheritedSettingLabels> | undefined;
}

export type InheritedSettingProps<T> = Omit<
  PartProps<"div">,
  keyof InheritedSettingOwnProps<T> | "children"
> &
  InheritedSettingOwnProps<T>;

const sizes = { sm: "text-[0.8125rem]/5", md: "text-sm", lg: "text-base" };

const asText = (value: unknown) =>
  typeof value === "object" ? JSON.stringify(value) : String(value);

const CONTROL = "input:not([type=hidden], [aria-hidden]), button, select, textarea, [tabindex]";

function Setting<T>(
  {
    value: valueProp,
    defaultValue,
    onValueChange,
    above,
    format,
    children,
    locked,
    name,
    serialize = asText,
    size = "md",
    disabled = false,
    labels,
    className,
    ...props
  }: InheritedSettingProps<T>,
  forwardedRef: ForwardedRef<HTMLDivElement>,
) {
  const words = { ...defaultLabels, ...labels };
  const id = useId();
  const reset = useFormReset(forwardedRef);
  const [setting, hold] = useResetValue<InheritedValue<T>>(
    reset.key,
    valueProp,
    defaultValue ?? { own: false, value: above.value },
    (a, b) => a.own === b.own && Object.is(a.value, b.value),
  );
  const setSetting = (next: InheritedValue<T>) => {
    hold(next);
    onValueChange?.(next);
  };
  const isLocked = locked !== undefined && locked !== null && locked !== false;
  const isOwn = setting.own && !isLocked;

  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, reset.ref);
  /** Where the focus goes after a press of one of the two buttons. */
  const goTo = useRef<"control" | "button" | null>(null);
  useIsomorphicLayoutEffect(() => {
    const box = root.current;
    const control = box
      ?.querySelector("[data-slot=inherited-setting-control]")
      ?.querySelector<HTMLElement>(CONTROL);
    // The control is the app's, so what describes it is added from here.
    if (control) {
      const described = (control.getAttribute("aria-describedby") ?? "").split(" ");
      if (!described.includes(`${id}from`)) {
        control.setAttribute(
          "aria-describedby",
          [...described, `${id}from`].filter(Boolean).join(" "),
        );
      }
    }
    const to = goTo.current;
    if (!to) return;
    const target =
      to === "control"
        ? control
        : box?.querySelector<HTMLElement>("[data-slot=inherited-setting-set]");
    // An owner of the value may answer later.
    if (!target) return;
    goTo.current = null;
    target.focus();
  });

  // A change from outside can take away what has the focus.
  useFocusHandover(root, `${isOwn} ${isLocked}`, () => {
    const box = root.current as HTMLDivElement;
    return (
      box.querySelector<HTMLElement>("[data-slot=inherited-setting-set]") ??
      box.querySelector<HTMLElement>(`[data-slot=inherited-setting-control] :is(${CONTROL})`) ??
      box
    );
  });

  const aboveWritten = <bdi data-slot="inherited-setting-value">{format(above.value)}</bdi>;
  const from = above.href ? (
    <a
      data-slot="inherited-setting-link"
      href={above.href}
      className="rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
    >
      <bdi>{above.from}</bdi>
    </a>
  ) : null;

  return usePart(
    "div",
    "inherited-setting",
    cn("flex w-full min-w-0 flex-col items-start gap-2 text-foreground wrap-anywhere", sizes[size]),
    {
      className,
      tabIndex: -1,
      ...props,
      children: (
        <>
          {isOwn ? (
            <>
              <Badge variant="secondary">{words.own}</Badge>
              <div data-slot="inherited-setting-control" className="w-full min-w-0">
                {children({
                  value: setting.value,
                  onValueChange: (value) => setSetting({ own: true, value }),
                  disabled,
                })}
              </div>
              <span id={`${id}from`} data-slot="inherited-setting-description" className="sr-only">
                {words.described(above.from)}
              </span>
              {serialize(setting.value) !== serialize(above.value) && (
                <p data-slot="inherited-setting-above" className="text-muted-foreground">
                  {words.aboveNow(above.from, aboveWritten)}
                </p>
              )}
              <Button
                variant="link"
                size="sm"
                data-slot="inherited-setting-back"
                className="h-auto min-h-6 whitespace-normal p-0 text-start"
                disabled={disabled}
                onClick={() => {
                  goTo.current = "button";
                  setSetting({ own: false, value: above.value });
                }}
              >
                {words.back(above.from)}
              </Button>
            </>
          ) : (
            <>
              <p data-slot="inherited-setting-same" className="min-w-0">
                {words.same(above.from, aboveWritten)}
              </p>
              {isLocked ? (
                <p data-slot="inherited-setting-locked" className="text-muted-foreground">
                  {locked}
                </p>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  data-slot="inherited-setting-set"
                  disabled={disabled}
                  onClick={() => {
                    goTo.current = "control";
                    setSetting({ own: true, value: above.value });
                  }}
                >
                  {words.setOwn}
                </Button>
              )}
            </>
          )}
          {(above.chain?.length || from) && (
            <div data-slot="inherited-setting-where" className="flex flex-wrap items-center gap-2">
              {from}
              {above.chain && above.chain.length > 0 && (
                <Popover>
                  <PopoverTrigger
                    render={
                      <Button variant="ghost" size="sm" data-slot="inherited-setting-chain" />
                    }
                  >
                    {words.chain}
                  </PopoverTrigger>
                  <PopoverContent>
                    <PopoverTitle>{words.chain}</PopoverTitle>
                    <ol data-slot="inherited-setting-levels" className="flex flex-col gap-1">
                      {above.chain.map((level) => (
                        <li
                          key={level.from}
                          data-slot="inherited-setting-level"
                          className="flex flex-wrap justify-between gap-x-4 wrap-anywhere"
                        >
                          <bdi data-slot="inherited-setting-name">{level.from}</bdi>
                          <span
                            data-slot="inherited-setting-set-to"
                            className={cn(level.value === null && "text-muted-foreground")}
                          >
                            {level.value === null ? words.notSet : format(level.value)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </PopoverContent>
                </Popover>
              )}
            </div>
          )}
          {name !== undefined && (
            <input
              type="hidden"
              name={name}
              disabled={disabled}
              value={isOwn ? serialize(setting.value) : ""}
            />
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-own": isOwn ? "" : undefined,
      "data-size": size,
      // A held key would go on into what has just got the focus.
      onKeyDownCapture: (event: KeyboardEvent) => {
        if (!event.repeat || event.key !== "Enter") return;
        event.preventDefault();
        event.stopPropagation();
      },
    },
  );
}

/**
 * One setting that comes from above: it says so, lets one set an own value, and goes back to the
 * common one. It stores nothing.
 */
export const InheritedSetting = forwardRef(Setting) as <T>(
  props: InheritedSettingProps<T> & RefAttributes<HTMLDivElement>,
) => ReactElement;
