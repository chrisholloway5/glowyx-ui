"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  memo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { type FormResult, useFormSubmit } from "../../hooks/use-form-submit.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { FieldSize } from "../../lib/field-styles.js";
import {
  builtInKinds,
  completeValues,
  type FormFieldOption,
  type FormFieldSpec,
  type FormSectionSpec,
  type FormSpec,
  fieldsIn,
  groupFields,
  isSection,
  judgeFields,
  problemsIn,
  type SchemaFormValues,
  shownFormFields,
} from "../../lib/schema-form-fields.js";
import { Button } from "./button.js";
import { Checkbox, CheckboxGroup } from "./checkbox.js";
import { ConditionalFields } from "./conditional-fields.js";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
} from "./field.js";
import { Form, type FormProps } from "./form.js";
import {
  FieldMark,
  FormActions,
  FormGrid,
  FormGridItem,
  FormSection,
  FormSectionContent,
  FormSectionDescription,
  FormSectionHeader,
  FormSectionTitle,
} from "./form-layout.js";
import { Input } from "./input.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";
import { NumberField } from "./number-field.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { Switch } from "./switch.js";
import { Textarea } from "./textarea.js";

export type { FormFieldOption, FormFieldSpec, FormSectionSpec, FormSpec, SchemaFormValues };
export { shownFormFields };

// biome-ignore lint/suspicious/noExplicitAny: each control has a type of its own
type Own = any; // eslint-disable-line -- as above

/** What a control of your own gets, together with the `props` of its field. */
export interface SchemaFormControlProps {
  name: string;
  /** `null` until there is one, unless the field has a `defaultValue`. */
  value: Own;
  onValueChange: (value: Own, ...details: Own[]) => void;
  required: boolean | undefined;
  disabled: boolean | undefined;
  readOnly: boolean | undefined;
  size: FieldSize;
  placeholder?: string | undefined;
  /** Set while the field is wrong. */
  "aria-invalid"?: true | undefined;
}

export type SchemaFormControls = Readonly<
  Record<string, (props: SchemaFormControlProps) => ReactNode>
>;

/** The words the form writes itself. */
export interface SchemaFormLabels {
  /** Read out beside the star of a field that has to be filled in. Default `"required"`. */
  required: string;
  /** Behind the label of a field that may stay empty. Default `"(optional)"`. */
  optional: string;
  /** What a select says before there is an answer. Default `"Choose…"`. */
  choose: string;
  /** The line of a select that takes an answer back. Default `"No answer"`. */
  none: string;
  /** What screen readers say when questions appear. Default `"More questions below"`. */
  more: string;
  /** Default `"Tick at least 2."`, with the field's `min`. */
  atLeast: (count: number) => string;
  /** Default `"Tick no more than 3."`, with the field's `max`. */
  atMost: (count: number) => string;
  /**
   * Stands above the button when `onSubmit` fails and nobody says why. Default: what
   * `useFormSubmit` says, that the connection may be at fault and that nothing is lost.
   */
  failed: string;
}

/** `failed` is the form's own word, and the hook that sends it has the English for it. */
type FieldWords = Omit<SchemaFormLabels, "failed">;

const english: FieldWords = {
  required: "required",
  optional: "(optional)",
  choose: "Choose…",
  none: "No answer",
  more: "More questions below",
  atLeast: (count) => `Tick at least ${count}.`,
  atMost: (count) => `Tick no more than ${count}.`,
};

export interface SchemaFormFieldsOwnProps {
  /** The fields, and sections of fields, in order. Plain JSON. */
  fields: FormSpec;
  /** The answers by name, when you keep them yourself. */
  values?: SchemaFormValues | undefined;
  /** What the fields begin with, and go back to when the form is reset. */
  defaultValues?: SchemaFormValues | undefined;
  /** Runs at each change with all answers, also of hidden fields, and the name of the one that changed. */
  onValuesChange?: ((values: SchemaFormValues, details: { name: string }) => void) | undefined;
  /**
   * Kinds of your own: any component that takes `name`, `value` and `onValueChange`. One with the
   * name of a built-in kind takes its place.
   */
  controls?: SchemaFormControls | undefined;
  /** The most fields beside each other. Where they don't fit there is one. Default `1`. */
  columns?: 1 | 2 | undefined;
  /** The height of the controls: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Where a section's title stands: above the fields, beside them, or on a card. Default `"stacked"`. */
  sectionLayout?: "stacked" | "aside" | "card" | undefined;
  /** Makes the sections' titles headings of this level. Default: plain text, which names the section. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Takes all fields out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows the answers, and lets nobody change them. Default `false`. */
  readOnly?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<SchemaFormLabels> | undefined;
}

const headings = {
  2: (props: HTMLAttributes<HTMLHeadingElement>) => <h2 {...props} />,
  3: (props: HTMLAttributes<HTMLHeadingElement>) => <h3 {...props} />,
  4: (props: HTMLAttributes<HTMLHeadingElement>) => <h4 {...props} />,
  5: (props: HTMLAttributes<HTMLHeadingElement>) => <h5 {...props} />,
  6: (props: HTMLAttributes<HTMLHeadingElement>) => <h6 {...props} />,
};

/** The answers, whoever keeps them, and what changes one of them. */
function useAnswers<E extends Element>(
  {
    fields,
    values,
    defaultValues = {},
    onValuesChange,
  }: Pick<SchemaFormFieldsOwnProps, "fields" | "values" | "defaultValues" | "onValuesChange">,
  forwardedRef: ForwardedRef<E>,
) {
  const { key, ref } = useFormReset(forwardedRef);
  const [stored, setStored] = useResetValue(key, values, defaultValues);
  // Two controls may report before React renders once, as when one lookup fills in an address.
  const latest = useRef(stored);
  useEffect(() => {
    latest.current = stored;
  });
  const change = useStableCallback((name: string, value: unknown) => {
    const next = { ...completeValues(fields, latest.current), [name]: value };
    latest.current = next;
    setStored(next);
    onValuesChange?.(next, { name });
  });
  const answers = useMemo(() => completeValues(fields, stored), [fields, stored]);
  return { answers, change, ref, key };
}

const optionOf = (option: string | FormFieldOption): FormFieldOption =>
  typeof option === "string" ? { value: option } : option;

const isBox = (kind: string | undefined) => kind === "checkbox" || kind === "switch";

/** The check of what no attribute of the browser says, or says in words that help nobody. */
function checkOf(
  { kind, required, min, max, pattern, patternMessage }: FormFieldSpec,
  labels: FieldWords,
) {
  if (kind === "checkboxes") {
    const least = Math.max(min ?? 0, required ? 1 : 0);
    return (value: unknown) => {
      const count = Array.isArray(value) ? value.length : 0;
      // Nothing at all is an answer when none is asked for.
      if (count < least && (count > 0 || required)) return labels.atLeast(least);
      return max !== undefined && count > max ? labels.atMost(max) : null;
    };
  }
  if (!pattern || !patternMessage) return undefined;
  return (value: unknown) => {
    try {
      const whole = new RegExp(`^(?:${pattern})$`, "u");
      return !value || whole.test(String(value)) ? null : patternMessage;
    } catch {
      // As a browser does with a pattern it can't read.
      return null;
    }
  };
}

interface SpecFieldProps {
  spec: FormFieldSpec;
  value: unknown;
  change: (name: string, value: unknown) => void;
  Control: SchemaFormControls[string] | undefined;
  size: FieldSize;
  disabled: boolean;
  readOnly: boolean;
  mark: "required" | "optional" | undefined;
  /** Whether other fields may stand beside it. */
  inGrid: boolean;
  labels: FieldWords;
}

/** One field as it would be written by hand. Drawn again only when something about it changes. */
const SpecField = memo(function SpecField({
  spec,
  value,
  change,
  Control,
  size,
  disabled,
  readOnly,
  mark,
  inGrid,
  labels,
}: SpecFieldProps) {
  const { name, kind = "text", description, placeholder, required, min, max, span } = spec;
  const options = (spec.options ?? []).map(optionOf);
  const type = kind === "choice" ? (options.length < 5 ? "radio" : "select") : kind;
  const set = (next: unknown) => change(name, next);
  const text = value === null || value === undefined ? "" : String(value);
  const shared = { required, readOnly };

  // In one piece, or the mark of a long label would stand beside its lines and not after its end.
  const label = (
    <span data-slot="schema-form-label" className="min-w-0 wrap-anywhere">
      {spec.label}
      {mark && (
        <>
          {/* A star never stands alone on a line. */}
          {mark === "required" ? "\u00a0" : " "}
          <FieldMark kind={mark} label={labels[mark]} className="ms-0" />
        </>
      )}
    </span>
  );
  const hint = description && <FieldDescription>{description}</FieldDescription>;

  const drawGroup = (group: "radio" | "checkboxes") => (
    <Fieldset
      render={
        group === "radio" ? (
          <RadioGroup value={text || null} onValueChange={set} {...shared} />
        ) : (
          <CheckboxGroup
            value={Array.isArray(value) ? value : []}
            onValueChange={(next) =>
              // In the order of the list, so that the same answers are always the same.
              set(options.map((option) => option.value).filter((one) => next.includes(one)))
            }
          />
        )
      }
    >
      <FieldsetLegend>{label}</FieldsetLegend>
      {hint}
      {options.map((option) => (
        <FieldItem key={option.value} disabled={option.disabled}>
          <FieldLabel>
            {group === "radio" ? (
              <RadioGroupItem value={option.value} />
            ) : (
              <Checkbox value={option.value} readOnly={readOnly} />
            )}
            <span data-slot="schema-form-option" className="min-w-0 wrap-anywhere">
              {option.label ?? option.value}
            </span>
          </FieldLabel>
          {option.description && <FieldDescription>{option.description}</FieldDescription>}
        </FieldItem>
      ))}
    </Fieldset>
  );

  const drawSelect = () => {
    // An answer that the list no longer offers is still the answer. Without a line of its own the
    // browser would show another one, and the form would send this.
    const known = options.some((option) => option.value === text);
    const offered = known || !text ? options : [...options, { value: text }];
    return (
      <NativeSelect
        size={size}
        value={text}
        onValueChange={(next) => set(next || null)}
        required={required}
        placeholder={required || readOnly ? (placeholder ?? labels.choose) : undefined}
        // HTML has no read-only select. One with nothing but its answer in it is one.
        aria-readonly={readOnly || undefined}
        className={readOnly ? "[--field-bg:var(--muted)]" : undefined}
      >
        {!required && !readOnly && (
          <NativeSelectOption value="">
            {text ? labels.none : (placeholder ?? labels.choose)}
          </NativeSelectOption>
        )}
        {(readOnly ? offered.filter((option) => option.value === text) : offered).map((option) => (
          <NativeSelectOption
            key={option.value}
            value={option.value}
            disabled={option.disabled && !readOnly}
          >
            {option.label ?? option.value}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    );
  };

  const drawControl = () => {
    if (Control) {
      return (
        <BaseField.Validity>
          {({ validity }) => (
            <Control
              name={name}
              value={value}
              onValueChange={set}
              {...shared}
              disabled={disabled}
              size={size}
              {...(placeholder !== undefined && { placeholder })}
              {...(validity.valid === false && { "aria-invalid": true })}
              {...spec.props}
            />
          )}
        </BaseField.Validity>
      );
    }
    if (type === "number") {
      return (
        <NumberField
          value={typeof value === "number" ? value : null}
          onValueChange={set}
          placeholder={placeholder}
          size={size}
          min={min}
          max={max}
          step={spec.step}
          {...shared}
        />
      );
    }
    if (type === "select") return drawSelect();
    const typed = {
      ...shared,
      value: text,
      onValueChange: set,
      placeholder,
      maxLength: spec.maxLength,
      autoComplete: spec.autoComplete,
    };
    if (type === "textarea") return <Textarea rows={3} {...typed} />;
    return (
      <Input
        type={/^(email|tel|url)$/.test(type) ? type : "text"}
        size={size}
        pattern={spec.patternMessage ? undefined : spec.pattern}
        {...typed}
      />
    );
  };

  const box = type === "switch" ? Switch : Checkbox;
  const draw = () => {
    if (!Control && (type === "radio" || type === "checkboxes")) return drawGroup(type);
    if (!Control && isBox(type)) {
      const Box = box;
      return (
        <>
          <FieldLabel>
            <Box checked={value === true} onCheckedChange={set} {...shared} /> {label}
          </FieldLabel>
          {hint}
        </>
      );
    }
    return (
      <>
        <FieldLabel>{label}</FieldLabel>
        {drawControl()}
        {hint}
      </>
    );
  };

  const field = (
    <Field
      name={name}
      disabled={disabled}
      validate={checkOf(spec, labels)}
      // The hint and the error of a box begin under its label's text.
      className={
        Control || !isBox(type)
          ? undefined
          : type === "switch"
            ? "[--glowyx-field-indent:--spacing(12)]"
            : "[--glowyx-field-indent:--spacing(6)]"
      }
    >
      {draw()}
      <FieldError />
    </Field>
  );
  const width = span ?? (type === "textarea" ? "full" : 1);
  return width === 1 || !inGrid ? field : <FormGridItem span={width}>{field}</FormGridItem>;
});

export type SchemaFormFieldsProps = SchemaFormFieldsOwnProps &
  Omit<PartProps<"div">, "children" | keyof SchemaFormFieldsOwnProps>;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** Tells whoever writes the list what is wrong with it, each thing once. */
function useProblems(
  fields: FormSpec,
  answers: SchemaFormValues,
  controls: SchemaFormControls | undefined,
) {
  const told = useRef(new Set<string>());
  useEffect(() => {
    try {
      if (process.env.NODE_ENV === "production") return;
    } catch {
      // No bundler, so no process: nobody is developing here.
      return;
    }
    for (const problem of problemsIn(fields, answers, Object.keys(controls ?? {}))) {
      if (told.current.has(problem)) continue;
      told.current.add(problem);
      console.warn(`Glowyx UI: in a Schema Form, ${problem}`);
    }
  }, [fields, answers, controls]);
}

/**
 * The fields of a Schema Form without the form: put them in a `Form` of yours, among other fields.
 * Their answers go with the form's data, and with `onValuesChange`.
 */
export const SchemaFormFields = forwardRef<HTMLDivElement, SchemaFormFieldsProps>(
  function SchemaFormFields(
    {
      fields,
      values,
      defaultValues,
      onValuesChange,
      controls,
      columns = 1,
      size = "md",
      sectionLayout = "stacked",
      headingLevel,
      disabled = false,
      readOnly = false,
      labels: ownLabels,
      ...props
    },
    forwardedRef,
  ) {
    const { answers, change, ref } = useAnswers(
      { fields, values, defaultValues, onValuesChange },
      forwardedRef,
    );
    useProblems(fields, answers, controls);
    const labels = useMemo(() => ({ ...english, ...ownLabels }), [ownLabels]);
    const shown = judgeFields(fields, answers);

    // The rarer kind is marked. A box that may stay empty is no question left open.
    const all = fieldsIn(fields);
    const needed = all.filter(({ required }) => required).length;
    const open = all.filter(({ required, kind }) => !required && !isBox(kind)).length;
    const rarer = needed < open ? "required" : "optional";
    const markOf = ({ required, kind }: FormFieldSpec) => {
      if (readOnly) return undefined;
      if (required) return rarer === "required" ? rarer : undefined;
      return rarer === "optional" && !isBox(kind) ? rarer : undefined;
    };

    const gap = size === "sm" ? "sm" : "md";
    const stack = size === "sm" ? "gap-4" : "gap-6";
    const drawFields = (list: readonly FormFieldSpec[]) =>
      groupFields(list).map((group) => {
        const first = group.fields[0]?.name;
        const cells = group.fields.map((spec) => {
          const { name, kind = "text" } = spec;
          const own = controls && Object.hasOwn(controls, kind) ? controls[kind] : undefined;
          return (
            <SpecField
              key={name}
              spec={own || builtInKinds.includes(kind) ? spec : { ...spec, kind: "text" }}
              value={answers[name]}
              change={change}
              Control={own}
              size={size}
              disabled={disabled || spec.disabled === true}
              readOnly={readOnly}
              mark={markOf(spec)}
              inGrid={columns > 1}
              labels={labels}
            />
          );
        });
        // A grid keeps a checkbox on the line of the control beside it, which is a gap where none is.
        const grid =
          columns > 1 ? (
            <FormGrid key={first} columns={columns} gap={gap}>
              {cells}
            </FormGrid>
          ) : (
            <div
              key={first}
              data-slot="schema-form-column"
              className={cn("flex min-w-0 flex-col", stack)}
            >
              {cells}
            </div>
          );
        return group.showIf ? (
          <ConditionalFields
            key={first}
            when={first !== undefined && shown.has(first)}
            variant="plain"
            shownLabel={labels.more}
          >
            {grid}
          </ConditionalFields>
        ) : (
          grid
        );
      });

    // Fields that stand between two sections, or before the first, are drawn together.
    const parts: (FormSectionSpec | FormFieldSpec[])[] = [];
    for (const entry of fields) {
      const last = parts.at(-1);
      if (isSection(entry)) parts.push(entry);
      else if (Array.isArray(last)) last.push(entry);
      else parts.push([entry]);
    }

    return usePart(
      "div",
      "schema-form-fields",
      `flex min-w-0 flex-col empty:hidden ${stack}`,
      {
        ...props,
        children: parts.map((part) =>
          Array.isArray(part) ? (
            drawFields(part)
          ) : part.fields.length === 0 ? null : (
            <FormSection
              key={`${part.title}\n${part.fields[0]?.name}`}
              layout={sectionLayout}
              // A title above nothing. A server's error for a hidden field still brings it back.
              className={
                part.fields.some(({ name }) => shown.has(name))
                  ? undefined
                  : "not-has-[[data-slot=field][data-invalid]]:hidden"
              }
            >
              <FormSectionHeader>
                <FormSectionTitle render={headingLevel && headings[headingLevel]}>
                  {part.title}
                </FormSectionTitle>
                {part.description && (
                  <FormSectionDescription>{part.description}</FormSectionDescription>
                )}
              </FormSectionHeader>
              <FormSectionContent className={stack}>{drawFields(part.fields)}</FormSectionContent>
            </FormSection>
          ),
        ),
      },
      ref as unknown as ForwardedRef<HTMLElement>,
    );
  },
);

export interface SchemaFormOwnProps extends SchemaFormFieldsOwnProps {
  /**
   * Runs once every field is right, with the answers of the fields that show and every value that
   * belongs to no field. The button loads until its promise settles. Give back what `useFormSubmit`
   * takes, `{ ok: false, errors: { email: "…" } }`, to show what a server said. Without it the
   * browser sends the form itself.
   */
  onSubmit?:
    | ((
        values: SchemaFormValues,
        options: { signal: AbortSignal },
        // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
      ) => void | Promise<FormResult | void>)
    | undefined;
  /** What is wrong with single fields, by name, when you send the form yourself. */
  errors?: Record<string, string> | undefined;
  /** Shows the button at work, when you send the form yourself. Default `false`. */
  loading?: boolean | undefined;
  /** The text of the button. Default `"Save"`. */
  submitLabel?: string | undefined;
  /** More buttons, after the one that sends the form. */
  actions?: ReactNode | undefined;
  /** Stands between the fields and the buttons, such as a note on what happens next. */
  children?: ReactNode | undefined;
}

export type SchemaFormProps = SchemaFormOwnProps &
  Omit<FormProps, keyof SchemaFormOwnProps | "onFormSubmit" | "className"> & {
    /** Styles the form. */
    className?: string | undefined;
  };

/**
 * A whole form from a list of its fields, for forms that nobody knows while the app is written. `ref`
 * and every other prop go to the `Form`.
 */
export const SchemaForm = forwardRef<HTMLFormElement, SchemaFormProps>(function SchemaForm(
  {
    fields,
    values,
    defaultValues,
    onValuesChange,
    controls,
    columns,
    size = "md",
    sectionLayout,
    headingLevel,
    disabled = false,
    readOnly = false,
    labels,
    onSubmit,
    errors,
    loading = false,
    submitLabel = "Save",
    actions,
    children,
    ...props
  },
  forwardedRef,
) {
  const { answers, change, ref, key } = useAnswers(
    { fields, values, defaultValues, onValuesChange },
    forwardedRef,
  );
  const reply = useFormSubmit<SchemaFormValues>(
    async (sent, options) => onSubmit?.(sent, options),
    { offlineMessage: labels?.failed },
  );
  // What a server said was about answers that a reset has taken away.
  const forget = useStableCallback(() => {
    if (!reply.pending) reply.reset();
  });
  useEffect(() => {
    if (key > 0) forget();
  }, [key, forget]);
  const allErrors = useMemo(() => ({ ...errors, ...reply.errors }), [errors, reply.errors]);

  const all = fieldsIn(fields);
  if (all.length === 0) return null;
  // An error for a field that isn't in the list would be said nowhere.
  const homeless = Object.entries(allErrors).flatMap(([name, message]) =>
    all.some((field) => field.name === name) ? [] : [message],
  );
  const look = { columns, size, sectionLayout, headingLevel, disabled, readOnly, labels };
  return (
    <Form
      ref={ref}
      data-slot="schema-form"
      errors={allErrors}
      onFormSubmit={
        onSubmit &&
        ((sent) => {
          const shown = judgeFields(fields, answers);
          const rest = { ...answers };
          for (const { name } of all) {
            // A hidden field that shows all the same, for an error, is in the form's own values.
            if (!shown.has(name) && !Object.hasOwn(sent, name)) delete rest[name];
          }
          reply.submit(rest);
        })
      }
      {...props}
    >
      <SchemaFormFields
        fields={fields}
        values={answers}
        onValuesChange={(next, { name }) => change(name, next[name])}
        controls={controls}
        {...look}
      />
      {children}
      <p
        role="alert"
        data-slot="schema-form-message"
        className="wrap-break-word text-destructive text-sm empty:hidden forced-colors:font-semibold"
      >
        {[reply.message, ...homeless].filter(Boolean).join(" ")}
      </p>
      {(!readOnly || actions) && (
        <FormActions>
          {!readOnly && (
            <Button
              type="submit"
              size={size}
              loading={loading || reply.pending}
              disabled={disabled}
            >
              {submitLabel}
            </Button>
          )}
          {actions}
        </FormActions>
      )}
    </Form>
  );
});
