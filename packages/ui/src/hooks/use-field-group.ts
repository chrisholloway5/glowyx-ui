"use client";

import { Field as BaseField } from "@base-ui/react/field";
import {
  type CSSProperties,
  createElement,
  type FocusEvent,
  Fragment,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactElement,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useFormReset, useResetValue } from "./use-form-reset.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** Several values under one label, such as the two ends of a range. `null` is empty. */
export type FieldGroupList = readonly (string | null)[];

/** One text, such as an ISO date, or a list. `null` is empty. */
export type FieldGroupValue = string | FieldGroupList | null;

export interface UseFieldGroupOptions<Value extends FieldGroupValue = string | null> {
  /** The value, when you keep it yourself. `null` is empty. */
  value?: Value | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: Value | undefined;
  /**
   * The name in the form's data, or one for each value of a list. The name of a Field around it comes
   * before a single one, and beside a list it is only what `Form` calls the group.
   */
  name?: (Value extends FieldGroupList ? readonly string[] : string) | undefined;
  /** Refuses an empty value, and a list with a gap. `"any"` takes a list with one value in it. */
  required?: boolean | "any" | undefined;
  /** Takes every part out of use and sends nothing. */
  disabled?: boolean | undefined;
  /** The parts can be read and focused but not changed. The value is sent, and isn't checked. */
  readOnly?: boolean | undefined;
  /** Marks the parts as wrong, whatever the Field says. */
  invalid?: boolean | undefined;
  /**
   * Why the value can't be sent, such as "Enter the year too", or a function that says so of a value.
   * FieldError shows it.
   */
  message?: string | ((value: Value) => string | undefined) | undefined;
  /** The id of a form that isn't around the group. */
  form?: string | undefined;
  /**
   * The part that takes the focus when the value is wrong or the label is clicked. Without it, the
   * first part that is empty, else the first that is marked as wrong, else the first.
   */
  focusRef?: RefObject<HTMLElement | null> | undefined;
}

/** What the Field around the group says about it. */
interface Told {
  labelledBy: string | undefined;
  describedBy: string | undefined;
  invalid: boolean;
  disabled: boolean;
}

/** What Base UI's control does when an input is entered, left or typed in. */
interface Handlers {
  onFocus?: ((event: FocusEvent<HTMLInputElement>) => void) | undefined;
  onBlur?: ((event: FocusEvent<HTMLInputElement>) => void) | undefined;
  onKeyDown?: ((event: KeyboardEvent<HTMLInputElement>) => void) | undefined;
}

/** All of it comes from `useFieldGroup`. */
export interface FieldGroupInputProps {
  values: readonly (string | null)[];
  name: string | readonly string[] | undefined;
  required: boolean | "any";
  disabled: boolean;
  readOnly: boolean;
  message: string;
  form: string | undefined;
  focusRef: RefObject<HTMLElement | null> | undefined;
  /** How often the focus has left the group. */
  departures: number;
  input: MutableRefObject<HTMLInputElement | null>;
  attach: (input: HTMLInputElement | null) => void;
  handlers: MutableRefObject<Handlers>;
  tell: (told: Told) => void;
}

/** For the frame around the parts. An attribute without a value isn't there, so yours stays. */
export interface FieldGroupRootProps {
  role: "group";
  "aria-labelledby"?: string | undefined;
  "aria-describedby"?: string | undefined;
  "data-field-group": "";
  "data-invalid"?: "" | undefined;
  "data-disabled"?: "" | undefined;
  "data-readonly"?: "" | undefined;
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

/** For each part. Give it a name of its own too: "Day". */
export interface FieldGroupPartProps {
  "aria-invalid"?: true | undefined;
  "aria-required"?: true | undefined;
  "data-field-group-part": "";
  /** The form of the group, so that Enter sends that one. */
  form?: string | undefined;
  disabled: boolean;
  /** Does nothing on a `<select>`, which HTML can't make read-only. */
  readOnly: boolean;
}

export interface UseFieldGroupReturn<Value extends FieldGroupValue = string | null> {
  /** The value now. */
  value: Value;
  /** Sets the value, unless you keep it yourself. */
  setValue: (value: Value) => void;
  /** Counts the resets of the form. Start again with whatever else you keep when it changes. */
  resets: number;
  /** Whether the group is disabled, by itself, by its Field or by a fieldset. */
  disabled: boolean;
  /** Whether its parts are marked as wrong. */
  invalid: boolean;
  /** Spread it on the frame, which has to be positioned: `relative`. */
  rootProps: FieldGroupRootProps;
  /** Spread it on each part. */
  partProps: FieldGroupPartProps;
  /** For one `FieldGroupInput` in the frame. */
  inputProps: FieldGroupInputProps;
}

const listOf = (value: FieldGroupValue) => (typeof value === "string" ? [value] : (value ?? []));

const sameValue = (a: FieldGroupValue, b: FieldGroupValue) =>
  a === b || JSON.stringify(a) === JSON.stringify(b);

// The inputs that count when a browser decides whether Enter sends a form without a button.
const typedIn =
  "input:not([type]), input:is([type=text], [type=search], [type=tel], [type=url], [type=email], [type=password], [type=number], [type=date], [type=month], [type=week], [type=time], [type=datetime-local])";

/**
 * Enter in an input sends its form. Without a submit button browsers do that only while the form has
 * one input, and a group has several: so it is done here, if the group is all there is to fill in.
 */
function sendByEnter(root: Element, form: HTMLFormElement | null) {
  if (!form || form.querySelector("input[type=image]")) return;
  const others = Array.from(form.elements).some(
    (el) =>
      (el as HTMLButtonElement).type === "submit" || (!root.contains(el) && el.matches(typedIn)),
  );
  if (!others) form.requestSubmit();
}

/**
 * Makes a control of several inputs, such as day, month and year, one control for `Field`, `Form` and
 * a plain form: one name, one value, one label, one error. Spread `rootProps` on the frame,
 * `partProps` on each part, and draw one `<FieldGroupInput {...inputProps} />` in the frame.
 *
 * The parts are plain inputs. An `Input` of this library would take the Field for itself.
 */
export function useFieldGroup(options?: UseFieldGroupOptions): UseFieldGroupReturn;
export function useFieldGroup(
  options: UseFieldGroupOptions<FieldGroupList>,
): UseFieldGroupReturn<FieldGroupList>;
export function useFieldGroup({
  value: ownValue,
  name,
  defaultValue = typeof name === "object" ? name.map(() => null) : null,
  required = false,
  disabled: ownDisabled = false,
  readOnly = false,
  invalid: ownInvalid = false,
  message,
  form,
  focusRef,
}: Omit<UseFieldGroupOptions<FieldGroupValue>, "message"> & {
  message?: string | ((value: never) => string | undefined) | undefined;
} = {}): Omit<UseFieldGroupReturn<FieldGroupValue>, "setValue"> & {
  setValue: (value: never) => void;
} {
  const input = useRef<HTMLInputElement | null>(null);
  const { key: resets, ref: attach } = useFormReset(input);
  const [value, setValue] = useResetValue<FieldGroupValue>(
    resets,
    ownValue,
    defaultValue,
    sameValue,
  );
  const handlers = useRef<Handlers>({});
  // Only a part of the Field can read what it says, so the input in the frame passes it on, before
  // anything is painted.
  const [told, setTold] = useState<Told>();
  const [departures, setDepartures] = useState(0);
  const inside = useRef(false);

  const values = listOf(value);
  const disabled = ownDisabled || told?.disabled === true;
  const invalid = !disabled && (ownInvalid || told?.invalid === true);
  const wanted = required === true || (required === "any" && !values.some(Boolean));

  return {
    value,
    setValue,
    resets,
    disabled,
    invalid,
    rootProps: {
      role: "group",
      ...(told?.labelledBy && { "aria-labelledby": told.labelledBy }),
      ...(told?.describedBy && { "aria-describedby": told.describedBy }),
      "data-field-group": "",
      ...(invalid && { "data-invalid": "" }),
      ...(disabled && { "data-disabled": "" }),
      ...(readOnly && { "data-readonly": "" }),
      onFocus: () => {
        inside.current = true;
        const currentTarget = input.current;
        if (currentTarget) {
          handlers.current.onFocus?.({ currentTarget } as FocusEvent<HTMLInputElement>);
        }
      },
      onBlur: ({ currentTarget, relatedTarget }) => {
        if (currentTarget.contains(relatedTarget)) return;
        inside.current = false;
        // A popup of the group stands elsewhere in the page, but React still brings its focus here,
        // and that is no departure. A microtask is too early: after a click or Tab, browsers run it
        // between the blur and the focus.
        setTimeout(() => {
          if (!inside.current) setDepartures((count) => count + 1);
        });
      },
      onKeyDown: (event) => {
        const { currentTarget: root, target, key, defaultPrevented } = event;
        const part = target as Element;
        if (key !== "Enter" || event.nativeEvent.isComposing || !input.current) return;
        if (!root.contains(part) || !part.matches(typedIn)) return;
        handlers.current.onKeyDown?.({
          currentTarget: input.current,
          key,
          defaultPrevented,
        } as KeyboardEvent<HTMLInputElement>);
        if (!defaultPrevented) sendByEnter(root, input.current.form);
      },
    },
    partProps: {
      ...(invalid && { "aria-invalid": true }),
      ...(wanted && { "aria-required": true }),
      "data-field-group-part": "",
      ...(form && { form }),
      disabled,
      readOnly,
    },
    inputProps: {
      values,
      name,
      required,
      disabled: ownDisabled,
      readOnly,
      message: (typeof message === "function" ? message(value as never) : message) ?? "",
      form,
      focusRef,
      departures,
      input,
      attach,
      handlers,
      tell: (next) =>
        setTold((last) =>
          last &&
          last.labelledBy === next.labelledBy &&
          last.describedBy === next.describedBy &&
          last.invalid === next.invalid &&
          last.disabled === next.disabled
            ? last
            : next,
        ),
    },
  };
}

// Not `display: none` and not `hidden`: the browser checks and focuses only what is on the page.
// Inline, because an app may load no CSS of ours. holdHiddenInputs looks for data-unseen.
const unseen: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

// A button has a value too, always empty. One that shows a value says data-placeholder without one.
const isEmpty = (part: Element) =>
  part.hasAttribute("data-placeholder") ||
  (!part.matches("button") && (part as HTMLInputElement).value === "");

/** The part of the group around `input` that has to be mended first. */
function partToMend(input: Element): HTMLElement | undefined {
  const all = input
    .closest("[data-field-group]")
    ?.querySelectorAll<HTMLElement>("[data-field-group-part]");
  const parts = Array.from(all ?? []).filter((part) => !part.matches(":disabled"));
  return (
    parts.find(isEmpty) ?? parts.find((part) => part.matches("[aria-invalid=true]")) ?? parts[0]
  );
}

/** Calls `report` when a `<fieldset>` around `element` is disabled or enabled. */
function watchFieldsets(element: Element, report: () => void): (() => void) | undefined {
  let fieldset = element.closest("fieldset");
  if (!fieldset) return;
  const observer = new MutationObserver(report);
  for (; fieldset; fieldset = fieldset.parentElement?.closest("fieldset") ?? null) {
    observer.observe(fieldset, { attributeFilter: ["disabled"] });
  }
  return () => observer.disconnect();
}

interface StandInProps extends FieldGroupInputProps {
  /** What Base UI gives its control. */
  control: Record<string, unknown>;
}

/** The input itself. A component, because what it does after a render has to come before Base UI's part. */
function StandIn({ control, ...group }: StandInProps): ReactElement {
  const { values, name: ownName, required, readOnly, message, form, focusRef } = group;
  const { input, handlers, tell } = group;
  const {
    onFocus,
    onBlur,
    onKeyDown,
    // eslint-disable-next-line -- it is only kept out of the rest
    onChange: _,
    name: fieldName,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    ...props
  } = control as Handlers & Record<string, unknown>;
  const refused = useRef(false);
  const nameOf = (i: number) =>
    typeof ownName === "object" ? ownName[i] : (fieldName as string | undefined);

  const report = useRef(() => {});
  // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
  useBrowserLayoutEffect(() => {
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    handlers.current = { onFocus, onBlur, onKeyDown };
    report.current = () =>
      tell({
        labelledBy: labelledBy as string | undefined,
        describedBy: describedBy as string | undefined,
        invalid: ariaInvalid === true,
        // Also by a fieldset, which only the browser knows about.
        disabled: input.current?.matches(":disabled") ?? false,
      });
    report.current();
  });
  useBrowserLayoutEffect(() => {
    input.current?.setCustomValidity(message);
  }, [message, input]);
  useEffect(
    () => (input.current ? watchFieldsets(input.current, () => report.current()) : undefined),
    [input],
  );

  return createElement(
    Fragment,
    null,
    // eslint-disable-next-line -- it wants what an earlier render or an event left there
    createElement("input", {
      ...props,
      type: "text",
      tabIndex: -1,
      "aria-hidden": true,
      autoComplete: "off",
      "data-unseen": "",
      style: unseen,
      required: required !== false,
      readOnly,
      form,
      onChange: () => {},
      onInvalid: () => {
        refused.current = true;
      },
      onFocus: ({ currentTarget }: FocusEvent<HTMLInputElement>) => {
        const passOn = () =>
          (focusRef?.current ?? partToMend(currentTarget))?.focus({
            focusVisible: true,
          } as FocusOptions);
        // The browser that refused the value shows its message once the focus is here, and takes it
        // away when the focus leaves. If the focus has left before, Firefox's message stays, over
        // the page, and swallows clicks.
        if (refused.current) setTimeout(passOn);
        else passOn();
        refused.current = false;
      },
    }),
    // What is sent. The input above has no name: with one, an empty group would send an empty text.
    ...values.map(
      (value, i) =>
        value &&
        nameOf(i) &&
        createElement("input", {
          key: i,
          type: "hidden",
          name: nameOf(i),
          value,
          disabled: props.disabled as boolean | undefined,
          form,
        }),
    ),
  );
}

/**
 * Stands for the group of `useFieldGroup` where a form expects one input: it is checked, takes the
 * focus and hands it to the right part. Nobody sees it, tabs to it or hears it.
 */
export function FieldGroupInput(props: FieldGroupInputProps): ReactElement {
  const { values, name, required, disabled, message, departures, input, attach, handlers } = props;
  const filled = values.filter(Boolean).length;
  // A list with a gap is no answer yet where all of it is asked for.
  const value =
    filled === 0 || (required === true && filled < values.length) ? "" : values.join("/");

  const showsError = useRef(false);
  // After StandIn's and Base UI's own effects: both the message and the value are in place by then.
  const seen = useRef({ departures, message, value });
  useBrowserLayoutEffect(() => {
    const last = seen.current;
    seen.current = { departures, message, value };
    const currentTarget = input.current;
    if (!currentTarget) return;
    if (last.departures !== departures) {
      handlers.current.onBlur?.({ currentTarget } as FocusEvent<HTMLInputElement>);
    } else if (last.message !== message && last.value === value && showsError.current) {
      // Base UI looks again when the value changes. This is the way to ask it when only the reason
      // has changed: what it does with Enter outside a Form.
      handlers.current.onKeyDown?.({
        currentTarget,
        key: "Enter",
        defaultPrevented: true,
      } as KeyboardEvent<HTMLInputElement>);
    }
  });

  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  return createElement(BaseField.Control, {
    ref: attach,
    name: typeof name === "string" ? name : undefined,
    disabled,
    value,
    render: (control, state) => {
      showsError.current = state.valid === false;
      return createElement(StandIn, { ...props, control: control as Record<string, unknown> });
    },
  });
}
