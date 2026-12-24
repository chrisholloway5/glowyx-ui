"use client";

import { Field as BaseField } from "@base-ui/react/field";
import {
  type ComponentPropsWithRef,
  type CSSProperties,
  type FocusEvent,
  type FocusEventHandler,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useId,
  useRef,
} from "react";

/** What belongs on the control that people see. Spread it, or pick what the control takes. */
export interface FormValueField {
  id: string;
  /** The FieldLabel's id. Without a Field, name the control yourself. */
  "aria-labelledby": string | undefined;
  /** The ids of the FieldDescription and the FieldError. */
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
  /** Leave it out where the control's role doesn't take it, such as a button or a group. */
  "aria-required": true | undefined;
  /** Whether it is disabled by itself, its Field or its Fieldset. */
  disabled: boolean;
  /** The same as `aria-invalid`, for the look. */
  invalid: boolean;
  /** Put both on the outermost element: moving between two parts of the control is no blur. */
  onFocus: FocusEventHandler<HTMLElement>;
  onBlur: FocusEventHandler<HTMLElement>;
}

export interface FormValueProps {
  /**
   * What the form gets. A list is sent as one entry for each value, all under one name. `null` and
   * an empty list send nothing, and an empty text sends an empty text; all three fail `required`.
   */
  value: string | readonly string[] | null;
  /** The name in the form's data. The name of a Field around it comes first. */
  name?: string | undefined;
  required?: boolean | undefined;
  /** Sends nothing and isn't checked. */
  disabled?: boolean | undefined;
  /** Sends its value and isn't checked, as a read-only input. */
  readOnly?: boolean | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** What takes the focus when the value is wrong, or the label is clicked. */
  focusRef: RefObject<HTMLElement | null>;
  /** Draws the control. */
  children: (field: FormValueField) => ReactNode;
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

type InputProps = ComponentPropsWithRef<"input"> & Record<`data-${string}`, unknown>;

/**
 * Gives a control without an input of its own, such as a rating or a signature, what an input has:
 * its value is sent with the form, `required` and a Field's `validate` check it, and the label,
 * description and error of its Field belong to it. It draws nothing itself.
 *
 * The control is yours: it keeps the value and passes it here as text. A reset of the form doesn't
 * change that value: listen for it, as `useFormReset` does. Outside a Field or a Form, an element
 * around it has to be positioned.
 *
 * `validate` and `onFormSubmit` get a list as one text with commas, because Base UI reads one input.
 * The form's data has each value by itself.
 */
export function FormValue({
  value,
  name: ownName,
  required = false,
  disabled: ownDisabled = false,
  readOnly = false,
  form,
  focusRef,
  children,
}: FormValueProps): ReactElement {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const refused = useRef(false);
  const values = typeof value === "string" ? [value] : (value ?? []);

  const draw = (
    {
      name,
      disabled,
      onFocus,
      onBlur,
      "aria-labelledby": labelledBy,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    }: InputProps,
    isInvalid: boolean,
  ) => {
    const invalid = isInvalid || ariaInvalid === true;
    // Base UI reads the value of what lost the focus, and here that isn't an input.
    const fromInput = (event: FocusEvent<HTMLElement>) =>
      Object.create(event, {
        currentTarget: { value: input.current },
      }) as FocusEvent<HTMLInputElement>;
    const within = ({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) =>
      currentTarget.contains(relatedTarget);
    return (
      <>
        {children({
          id: `${id}-control`,
          "aria-labelledby": labelledBy,
          "aria-describedby": describedBy,
          "aria-invalid": invalid || undefined,
          "aria-required": required || undefined,
          disabled: disabled === true,
          invalid,
          onFocus: (event) => {
            if (!within(event)) onFocus?.(fromInput(event));
          },
          onBlur: (event) => {
            if (!within(event)) onBlur?.(fromInput(event));
          },
        })}
        {/* What is checked. It comes right after the control, where useFormReset looks for the form.
            It has no name: with one, a list would be sent as one text, and nothing as an empty one. */}
        <input
          {...props}
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
          data-unseen=""
          style={unseen}
          disabled={disabled}
          required={required}
          readOnly={readOnly}
          form={form}
          onChange={() => {}}
          onInvalid={() => {
            refused.current = true;
          }}
          onFocus={() => {
            const passOn = () => focusRef.current?.focus({ focusVisible: true } as FocusOptions);
            // The browser that refused the value shows its message once the focus is here, and takes
            // it away when the focus leaves. If the focus has left before, Firefox's message stays,
            // over the page, and swallows clicks.
            if (refused.current) setTimeout(passOn);
            else passOn();
            refused.current = false;
          }}
        />
        {name &&
          values.map((each, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a value may be there twice, and nothing in the input outlives it
            <input key={i} type="hidden" name={name} value={each} disabled={disabled} form={form} />
          ))}
      </>
    );
  };

  return (
    <BaseField.Control
      ref={input}
      name={ownName}
      disabled={ownDisabled}
      value={values.join(",")}
      render={(props, state) => draw(props as InputProps, state.valid === false)}
    />
  );
}
