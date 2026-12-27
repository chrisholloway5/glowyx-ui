"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useId,
  useRef,
} from "react";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { runsScript } from "../../lib/script-address.js";
import { tabbableIn } from "../../lib/tabbable.js";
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

/** The two buttons, whose press puts something else in their place. */
const BUTTONS = "[data-slot=inherited-setting-set], [data-slot=inherited-setting-back]";
/** As long as the two halves of a double press may be apart, in ms, and as far, in px. */
const DOUBLE = 500;
const NEAR = 5;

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
  const box = useRef<HTMLDivElement>(null);
  /** Where the focus goes after a press of one of the two buttons. */
  const goTo = useRef<"control" | "button" | null>(null);
  /** The press that has put something new below the pointer. */
  const press = useRef<{ x: number; y: number; at: number } | null>(null);
  /** Whether the Enter that is held began on one of the two buttons. */
  const isHeld = useRef(false);

  const controlNow = () => (box.current ? tabbableIn(box.current)[0] : undefined);
  const buttonNow = () =>
    root.current?.querySelector<HTMLElement>("[data-slot=inherited-setting-set]");

  // The control is the app's, so what describes it is added from here, and again when it loses it.
  const describe = useStableCallback(() => {
    const control = controlNow();
    const part = control?.closest("[role=radiogroup]") ?? control;
    const described = (part?.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
    if (!part || described.includes(`${id}from`)) return;
    part.setAttribute("aria-describedby", [...described, `${id}from`].join(" "));
  });
  useEffect(() => {
    if (!isOwn || !box.current) return;
    describe();
    const observer = new MutationObserver(describe);
    const attributeFilter = ["aria-describedby"];
    observer.observe(box.current, { subtree: true, childList: true, attributeFilter });
    return () => observer.disconnect();
  }, [isOwn, describe]);

  const go = useStableCallback(() => {
    if (!goTo.current || !root.current) return;
    const { activeElement, body } = root.current.ownerDocument;
    // Whoever has gone elsewhere since isn't fetched back.
    const isAway = activeElement && activeElement !== body && !root.current.contains(activeElement);
    const target = goTo.current === "control" ? controlNow() : buttonNow();
    // An owner of the value may answer later.
    if (!target && !isAway) return;
    goTo.current = null;
    if (!isAway) target?.focus();
  });
  useIsomorphicLayoutEffect(() => {
    go();
    // Some controls can be seen only once they have measured themselves.
    const frame = goTo.current && requestAnimationFrame(go);
    return () => {
      if (frame) cancelAnimationFrame(frame);
    };
  });

  // A change from outside can take away what has the focus.
  useFocusHandover(root, {}, () => buttonNow() ?? controlNow() ?? root.current);

  const swap = (event: MouseEvent, to: "control" | "button") => {
    goTo.current = to;
    press.current = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    setSetting({ own: to === "control", value: above.value });
  };
  /** The second half of a double press is meant for the button, not for what stands there now. */
  const isSecond = (event: MouseEvent) => {
    const { current } = press;
    if (event.type !== "pointerdown") return event.detail > 1 && current !== null;
    return (
      current !== null &&
      // A test presses twice within no time, and means it.
      event.nativeEvent.isTrusted &&
      event.timeStamp - current.at < DOUBLE &&
      Math.hypot(event.clientX - current.x, event.clientY - current.y) < NEAR
    );
  };
  const onPress = (event: MouseEvent) => {
    if (isSecond(event)) {
      event.preventDefault();
      event.stopPropagation();
    } else if (event.type !== "click") press.current = null;
  };

  const aboveWritten = <bdi data-slot="inherited-setting-value">{format(above.value)}</bdi>;
  const from =
    above.href && !runsScript(above.href) ? (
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
      role: props["aria-label"] || props["aria-labelledby"] ? "group" : undefined,
      ...props,
      children: (
        <>
          {isOwn ? (
            <>
              <Badge variant="secondary">{words.own}</Badge>
              <div ref={box} data-slot="inherited-setting-control" className="w-full min-w-0">
                {children({
                  value: setting.value,
                  onValueChange: (value) => setSetting({ own: true, value }),
                  disabled,
                })}
              </div>
              <span id={`${id}from`} data-slot="inherited-setting-description" hidden>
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
                className="h-auto min-h-6 max-w-full whitespace-normal p-0 text-start"
                disabled={disabled}
                focusableWhenDisabled
                onClick={(event) => swap(event, "button")}
              >
                {words.back(above.from)}
              </Button>
            </>
          ) : (
            <>
              <p id={`${id}same`} data-slot="inherited-setting-same" className="min-w-0">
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
                  aria-describedby={`${id}same`}
                  disabled={disabled}
                  focusableWhenDisabled
                  onClick={(event) => swap(event, "control")}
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
                      <Button
                        variant="link"
                        size="sm"
                        data-slot="inherited-setting-chain"
                        className="h-auto min-h-6 max-w-full whitespace-normal p-0 text-start"
                      />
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
        if (event.key !== "Enter") return;
        if (!event.repeat) isHeld.current = (event.target as Element).matches(BUTTONS);
        else if (isHeld.current) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      onPointerDownCapture: (event: PointerEvent) => onPress(event),
      onMouseDownCapture: onPress,
      onClickCapture: onPress,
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
