"use client";

import { cn } from "cn";
import {
  createContext,
  type FormEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  fillPromptTemplate,
  type PromptTemplateField,
  type PromptTemplateFields,
  type PromptTemplatePart,
  parsePromptTemplate,
  promptTemplateValue,
} from "../../lib/prompt-template-parts.js";
import { isSubmitKey } from "../../lib/submit-key.js";
import { Button } from "./button.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { InlineMessage } from "./inline-message.js";
import { Input } from "./input.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Textarea } from "./textarea.js";

/** Both also work without the component, on a server too, which imports them from `lib/prompt-template-parts`. */
export { fillPromptTemplate, parsePromptTemplate };

type Size = "sm" | "md" | "lg";
type Layout = "inline" | "form";
type Values = Record<string, string>;

export interface PromptTemplateLabels {
  /** The button that hands the text over. Default `"Use"`. */
  use: string;
  /** The button that shows the finished text. Default `"Preview"`. */
  preview: string;
  /** What to choose in order to leave out an optional choice. Default `"None"`. */
  none: string;
  /** Said of a gap that is empty and may not be. Default: "“topic” is still empty." */
  missing: (label: string) => string;
}

const englishLabels: PromptTemplateLabels = {
  use: "Use",
  preview: "Preview",
  none: "None",
  missing: (label) => `“${label}” is still empty.`,
};

export interface PromptTemplateOwnProps {
  /** The prompt, with a name in braces for each gap: `"Write a {tone} reply"`. A plain brace is written twice. */
  template: string;
  /** What is known of each gap, by its name. One that isn't here is a required text. */
  fields?: PromptTemplateFields | undefined;
  /** What stands in the gaps, by their names, when you keep it yourself. */
  values?: Readonly<Values> | undefined;
  /** What stands in the gaps to begin with. */
  defaultValues?: Readonly<Values> | undefined;
  /** Called when somebody fills a gap, with all the values. */
  onValuesChange?: ((values: Values) => void) | undefined;
  /**
   * Called with the finished text and the values in it, once nothing is missing. Return a promise and
   * the button waits for it.
   */
  onUse?: ((text: string, values: Values) => unknown) | undefined;
  /** The gaps stand in the sentence, or as fields under it. Default `"inline"`. */
  layout?: Layout | undefined;
  /** The size of the text, the fields and the buttons. Default `"md"`. */
  size?: Size | undefined;
  /** Marks the empty gaps from the start, and not only once somebody wants to use it. Default `false`. */
  showMissing?: boolean | undefined;
  /** Takes all of it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The name of the form, for screen readers. Default `"Prompt template"`. */
  label?: string | undefined;
  /** The words it writes itself, for a page in another language. */
  labels?: Partial<PromptTemplateLabels> | undefined;
}

/** Without children it shows a PromptTemplateText and PromptTemplateActions. */
export type PromptTemplateProps = PromptTemplateOwnProps &
  Omit<PartProps<"form">, keyof PromptTemplateOwnProps | "action" | "method" | "onSubmit">;

/** A gap with all that is known of it. */
interface Gap extends PromptTemplateField {
  name: string;
  label: string;
  /** The value, or `""`. */
  value: string;
  /** What it shows: the value, or the label of what was chosen. */
  shown: string;
  /** Set when it is empty, may not be, and people should be told. */
  message: string | undefined;
  /** The id of that message in the sentence's layout. */
  messageId: string;
}

interface TemplateState {
  parts: readonly PromptTemplatePart[];
  gaps: ReadonlyMap<string, Gap>;
  setValue: (name: string, value: string) => void;
  /** The finished text, or `null` while something is missing. */
  text: string | null;
  size: Size;
  layout: Layout;
  labels: PromptTemplateLabels;
  disabled: boolean;
  pending: boolean;
}

const TemplateContext = createContext<TemplateState | null>(null);

function useTemplate(part: string): TemplateState {
  const state = useContext(TemplateContext);
  if (!state) throw new Error(`Glowyx UI: ${part} must be used inside a PromptTemplate.`);
  return state;
}

const optionOf = (option: string | { value: string; label?: string | undefined }) =>
  typeof option === "string"
    ? { value: option, label: option }
    : { value: option.value, label: option.label ?? option.value };

/** On one line, a break in what is pasted is a space. A row of spaces is tried from its first only. */
const onOneLine = (text: string) => text.replace(/(?:(?<![^\S\n])[^\S\n]+)?[\r\n]+[^\S\n]*/g, " ");

const isPromise = (result: unknown): result is PromiseLike<unknown> =>
  typeof (result as PromiseLike<unknown> | undefined)?.then === "function";

/** Finds the control of a gap. The names may hold anything a selector would trip over. */
const controlOf = (root: HTMLElement | null, name: string) =>
  [...(root?.querySelectorAll<HTMLElement>("[data-gap]") ?? [])].find(
    (control) => control.dataset.gap === name,
  );

/** A ready-made prompt with gaps to fill in. `onUse` gets the finished text, never one with a gap in it. */
export const PromptTemplate = forwardRef<HTMLFormElement, PromptTemplateProps>(
  function PromptTemplate(
    {
      template,
      fields,
      values,
      defaultValues = {},
      onValuesChange,
      onUse,
      layout = "inline",
      size = "md",
      showMissing = false,
      disabled = false,
      label = "Prompt template",
      labels: ownLabels,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const [held, change] = useControllableState<Readonly<Values>>({
      value: values,
      defaultValue: defaultValues,
      onValueChange: (next) => onValuesChange?.({ ...next }),
      name: "values",
    });
    /** How often somebody wanted to use it while something was missing. */
    const [tries, setTries] = useState(0);
    const [pending, setPending] = useState(false);
    const id = useId();
    const form = useRef<HTMLFormElement | null>(null);
    const ref = useMergedRefs<HTMLFormElement>(form, forwardedRef);

    const [lastTemplate, setLastTemplate] = useState(template);
    if (template !== lastTemplate) {
      setLastTemplate(template);
      setTries(0);
    }

    const parts = useMemo(() => parsePromptTemplate(template), [template]);
    const filled = fillPromptTemplate(template, held, fields);
    /** The gap to go to, once it is marked: a screen reader then finds the message with it. */
    const goTo = useRef<string | undefined>(undefined);
    useIsomorphicLayoutEffect(() => {
      const name = goTo.current;
      goTo.current = undefined;
      if (name !== undefined) controlOf(form.current, name)?.focus();
    });

    const mounted = useRef(false);
    useEffect(() => {
      mounted.current = true;
      return () => {
        mounted.current = false;
      };
    }, []);

    const labels = { ...englishLabels, ...ownLabels };
    const gaps = new Map<string, Gap>();
    for (const part of parts) {
      if (part.type !== "gap" || gaps.has(part.name)) continue;
      const { name } = part;
      const field = fields && Object.hasOwn(fields, name) ? fields[name] : undefined;
      const value = promptTemplateValue(name, held, fields);
      const called = field?.label ?? name.replace(/[_-]+/g, " ");
      const isMissing = (showMissing || tries > 0) && filled.missing.includes(name);
      gaps.set(name, {
        ...field,
        name,
        label: called,
        value,
        shown:
          field?.options?.map(optionOf).find((option) => option.value === value)?.label ?? value,
        message: isMissing ? labels.missing(called) : undefined,
        messageId: `${id}-${gaps.size}`,
      });
    }

    const state: TemplateState = {
      parts,
      gaps,
      setValue: (name, value) =>
        change((last) => {
          const next: Values = { ...last };
          // With what the other gaps began with, so that the owner has the whole.
          for (const gap of gaps.values())
            next[gap.name] = promptTemplateValue(gap.name, last, fields);
          next[name] = value;
          return next;
        }),
      text: filled.missing.length > 0 ? null : filled.text,
      size,
      layout,
      labels,
      disabled,
      pending,
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
      // React lets the submit of a form in a dialog bubble up to here.
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      if (disabled || pending) return;
      if (filled.missing.length > 0) {
        goTo.current = filled.missing[0];
        setTries(tries + 1);
        return;
      }
      const result = onUse?.(
        filled.text,
        Object.fromEntries([...gaps.values()].map(({ name, value }) => [name, value])),
      );
      if (!isPromise(result)) return;
      setPending(true);
      const end = () => {
        if (mounted.current) setPending(false);
      };
      // An error goes on to whoever watches for those that nobody caught.
      Promise.resolve(result).finally(end);
    };

    return usePart(
      "form",
      "prompt-template",
      "flex min-w-0 flex-col gap-4 text-foreground",
      {
        ...props,
        children: (
          <TemplateContext.Provider value={state}>
            {children ?? (
              <>
                <PromptTemplateText />
                <PromptTemplateActions />
              </>
            )}
          </TemplateContext.Provider>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        "aria-label": label,
        "data-layout": layout,
        "data-size": size,
        "data-disabled": disabled ? "" : undefined,
        noValidate: true,
        onSubmit: submit,
        onReset: (event: FormEvent<HTMLFormElement>) => {
          if (event.target !== event.currentTarget || event.defaultPrevented) return;
          change(defaultValues);
          setTries(0);
        },
      },
    );
  },
);

/** The text's own size, and 16px on a phone, or iOS zooms into the gap. */
const textSizes: Record<Size, string> = {
  sm: "text-base sm:text-sm pointer-coarse:text-base",
  md: "text-base",
  lg: "text-lg",
};

const tileClasses = [
  "mx-0.5 max-w-[calc(100%-1em)] rounded-md border text-start text-foreground",
  "border-[color-mix(in_oklab,var(--primary)_55%,var(--background))] bg-[color-mix(in_oklab,var(--primary)_10%,var(--background))]",
  "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
].join(" ");

/** Marks that belong to the word before them, and to the one after them. */
const closing = /^[\p{Pe}\p{Pf}"'.,:;!?%…،؛؟।。、，．！？：；]+/u;
const opening = /[\p{Ps}\p{Pi}"'¿¡#@]+$/u;

/**
 * Cuts the marks off the texts that stand right after a gap to fill in, and right before one. A browser
 * breaks the line on both sides of a box, so a comma would begin a line. They stand in one piece with it.
 */
function cutTexts(parts: readonly PromptTemplatePart[]) {
  const isBox = (index: number) => {
    const part = parts[index];
    if (part?.type !== "gap") return false;
    return parts.findIndex((one) => one.type === "gap" && one.name === part.name) === index;
  };
  return parts.map((part, index) => {
    if (part.type !== "text") return undefined;
    const after = (isBox(index - 1) && closing.exec(part.text)?.[0]) || "";
    const rest = part.text.slice(after.length);
    const before = (isBox(index + 1) && opening.exec(rest)?.[0]) || "";
    return { after, text: rest.slice(0, rest.length - before.length), before };
  });
}

export type PromptTemplateTextProps = Omit<PartProps<"div">, "children">;

/** The sentence with its gaps, or in the layout `form` the sentence with a field for each gap under it. */
export const PromptTemplateText = forwardRef<HTMLElement, PromptTemplateTextProps>(
  function PromptTemplateText(props, ref) {
    const { parts, gaps, layout, size } = useTemplate("PromptTemplateText");
    const inline = layout === "inline";
    const wrong = [...gaps.values()].filter(({ message }) => message);
    const seen = new Set<string>();
    const texts = inline ? cutTexts(parts) : [];
    return usePart(
      "div",
      "prompt-template-text",
      "flex min-w-0 flex-col gap-4",
      {
        ...props,
        children: (
          <>
            <div
              data-slot="prompt-template-sentence"
              className={cn(
                "wrap-anywhere min-w-0 whitespace-pre-wrap",
                textSizes[size],
                // Room for the tiles of one line above those of the next.
                inline && gaps.size > 0 ? "leading-[2.25]" : "leading-relaxed",
              )}
            >
              {parts.map((part, index) => {
                const gap = part.type === "gap" ? gaps.get(part.name) : undefined;
                const first = gap && !seen.has(gap.name);
                if (gap) seen.add(gap.name);
                if (part.type === "text") {
                  const { text } = texts[index] ?? part;
                  // biome-ignore lint/suspicious/noArrayIndexKey: a part is known by its place.
                  return <span key={index}>{text}</span>;
                }
                if (!gap) return null;
                // By its name, so that a gap keeps the focus when the text around it changes.
                // biome-ignore lint/suspicious/noArrayIndexKey: see above.
                if (!inline || !first) return <Echo key={`${gap.name} ${index}`} gap={gap} />;
                return (
                  <span
                    key={gap.name}
                    data-slot="prompt-template-unit"
                    className="whitespace-nowrap"
                  >
                    {texts[index - 1]?.before}
                    {gap.options ? <ChoiceGap gap={gap} /> : <TextGap gap={gap} />}
                    {texts[index + 1]?.after}
                  </span>
                );
              })}
            </div>
            {inline && wrong.length > 0 && (
              // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for none.
              <ul role="list" data-slot="prompt-template-missing" className="flex flex-col gap-1">
                {wrong.map(({ name, message, messageId }) => (
                  <li key={name} data-slot="prompt-template-message" className="flex">
                    <InlineMessage id={messageId} tone="error" size={size === "sm" ? "sm" : "md"}>
                      {message}
                    </InlineMessage>
                  </li>
                ))}
              </ul>
            )}
            {!inline && gaps.size > 0 && (
              <div data-slot="prompt-template-fields" className="flex min-w-0 flex-col gap-4">
                {[...gaps.values()].map((gap) => (
                  <FormField key={gap.name} gap={gap} />
                ))}
              </div>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

/** The value in a sentence that isn't edited there: the second place of a gap, and the layout `form`. */
function Echo({ gap: { shown, label } }: { gap: Gap }) {
  const isEmpty = shown.trim() === "";
  return (
    <span
      data-slot="prompt-template-echo"
      data-empty={isEmpty ? "" : undefined}
      className={cn(
        "font-medium",
        isEmpty &&
          "text-muted-foreground underline decoration-dashed decoration-from-font underline-offset-4",
      )}
    >
      {isEmpty ? label : shown}
    </span>
  );
}

/** What a gap in the sentence tells about itself besides its name. */
function useGapWords({ message, messageId, description }: Gap) {
  const hintId = useId();
  return {
    describedBy:
      [message && messageId, description && hintId].filter(Boolean).join(" ") || undefined,
    hint: description && (
      <span hidden id={hintId}>
        {description}
      </span>
    ),
  };
}

/** Enter uses the prompt, and in a gap of several lines Ctrl+Enter or Cmd+Enter does. */
function useOnEnter(multiline: boolean | undefined) {
  return (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isSubmitKey(event, multiline ? "mod-enter" : "enter")) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  };
}

/**
 * A text box that is as large as its text: an unseen copy of the text makes the room, in every browser
 * and on a server too. It grows along the line, and takes more lines once that is full.
 */
function TextGap({ gap }: { gap: Gap }) {
  const { disabled, setValue } = useTemplate("PromptTemplateText");
  const { name, label, value, placeholder = label, multiline, required, message } = gap;
  const { describedBy, hint } = useGapWords(gap);
  const onKeyDown = useOnEnter(multiline);
  return (
    <span
      data-slot="prompt-template-gap"
      data-empty={value.trim() === "" ? "" : undefined}
      className={cn(
        // A grid stands on its first line. A block would stand on its last, also where that is cut off.
        "relative my-0.75 inline-grid min-w-10 grid-cols-[minmax(0,auto)] align-baseline leading-normal",
        tileClasses,
        "data-empty:border-dashed",
        "has-focus-visible:border-ring has-focus-visible:border-solid has-focus-visible:ring-(length:--glowyx-ring-width,3px) has-focus-visible:ring-ring",
        "has-aria-invalid:border-destructive has-aria-invalid:has-focus-visible:ring-destructive",
        "forced-colors:has-aria-invalid:border-2 forced-colors:has-focus-visible:outline-2 forced-colors:has-focus-visible:outline-[Highlight]",
        "has-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) has-disabled:opacity-50 forced-colors:has-disabled:border-[GrayText] forced-colors:has-disabled:opacity-100",
      )}
    >
      <span
        aria-hidden="true"
        data-slot="prompt-template-measure"
        // Ten lines, then the box scrolls: a letter that is pasted in would fill the page. Clipped and not
        // hidden, or the tile would lose its baseline and stand higher than the sentence.
        className="wrap-anywhere invisible block max-h-[calc(10lh+0.25rem)] overflow-clip whitespace-pre-wrap px-2 py-0.5"
      >
        {/* With a last letter of no width, or an empty last line would have no height. */}
        {`${value || placeholder}\u200b`}
      </span>
      <textarea
        data-slot="prompt-template-input"
        data-gap={name}
        rows={1}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={label}
        aria-required={required !== false || undefined}
        aria-invalid={message ? true : undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        className={cn(
          "wrap-anywhere absolute inset-0 block size-full resize-none overflow-y-auto rounded-[inherit] border-0 bg-transparent px-2 py-0.5 [font:inherit]",
          "text-inherit placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground placeholder:opacity-100",
          "focus-visible:outline-hidden disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
        )}
        onKeyDown={onKeyDown}
        onChange={({ currentTarget: box }) => {
          if (!multiline && box.value.includes("\n")) {
            const caret = onOneLine(box.value.slice(0, box.selectionStart)).length;
            box.value = onOneLine(box.value);
            box.setSelectionRange(caret, caret);
          }
          setValue(name, box.value);
        }}
      />
      {hint}
    </span>
  );
}

/** The options as Select takes them, with one that leaves the gap empty where it may be. */
function useOptions({ options = [], required, value }: Gap) {
  const { labels } = useTemplate("PromptTemplateText");
  const items: { value: string | null; label: string }[] = options.map(optionOf);
  if (required === false) items.unshift({ value: null, label: labels.none });
  // A value from elsewhere that isn't among them is shown as it is.
  else if (value && !items.some((item) => item.value === value))
    items.push({ value, label: value });
  return items;
}

interface ChoiceProps {
  gap: Gap;
  size: Size;
  className?: string | undefined;
  "aria-label"?: string | undefined;
  "aria-describedby"?: string | undefined;
}

function Choice({ gap, ...trigger }: ChoiceProps) {
  const { disabled, setValue } = useTemplate("PromptTemplateText");
  const items = useOptions(gap);
  return (
    <Select
      items={items}
      value={gap.value || null}
      onValueChange={(next) => setValue(gap.name, next ?? "")}
      disabled={disabled}
    >
      <SelectTrigger data-gap={gap.name} aria-invalid={gap.message ? true : undefined} {...trigger}>
        {/* Not Base UI's own placeholder: with an option for none it would show that one's label. */}
        <SelectValue className={gap.value ? undefined : "text-muted-foreground"}>
          {gap.value ? gap.shown : (gap.placeholder ?? gap.label)}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false}>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ChoiceGap({ gap }: { gap: Gap }) {
  const { size } = useTemplate("PromptTemplateText");
  const { describedBy, hint } = useGapWords(gap);
  return (
    <>
      <Choice
        gap={gap}
        size={size}
        aria-label={gap.label}
        aria-describedby={describedBy}
        className={cn(
          "inline-flex h-auto w-auto min-w-0 gap-1 px-2 py-0.5 align-baseline text-[length:inherit] leading-normal shadow-none",
          tileClasses,
          !gap.value && "border-dashed",
        )}
      />
      {hint}
    </>
  );
}

/** A gap as a field, in the layout `form`. */
function FormField({ gap }: { gap: Gap }) {
  const { size, disabled, setValue } = useTemplate("PromptTemplateText");
  const { name, label, value, description, placeholder, multiline, required, message } = gap;
  const onKeyDown = useOnEnter(true);
  const control = {
    "data-gap": name,
    value,
    placeholder,
    autoComplete: "off",
    "aria-required": required !== false || undefined,
  } as const;
  return (
    <Field invalid={message !== undefined} disabled={disabled}>
      <FieldLabel>{label}</FieldLabel>
      {gap.options ? (
        <Choice gap={gap} size={size} />
      ) : multiline ? (
        <Textarea
          {...control}
          autoGrow
          className="max-h-60"
          onKeyDown={onKeyDown}
          onValueChange={(next) => setValue(name, next)}
        />
      ) : (
        <Input {...control} size={size} onValueChange={(next) => setValue(name, next)} />
      )}
      {description && <FieldDescription>{description}</FieldDescription>}
      {message && <FieldError match>{message}</FieldError>}
    </Field>
  );
}

export interface PromptTemplateActionsOwnProps {
  /** Whether there is a button that shows the finished text. Default `true`. */
  showPreview?: boolean | undefined;
}

export type PromptTemplateActionsProps = PromptTemplateActionsOwnProps & PartProps<"div">;

/** The row with Preview and Use. Its children, such as a button for another template, stand before them. */
export const PromptTemplateActions = forwardRef<HTMLElement, PromptTemplateActionsProps>(
  function PromptTemplateActions({ showPreview = true, children, ...props }, ref) {
    const state = useTemplate("PromptTemplateActions");
    const { parts, gaps, text, size, labels, disabled, pending } = state;
    const [open, setOpen] = useState(false);
    const previewId = useId();
    return usePart(
      "div",
      "prompt-template-actions",
      "flex min-w-0 flex-col gap-3",
      {
        ...props,
        children: (
          <>
            <div
              data-slot="prompt-template-buttons"
              className="flex min-w-0 flex-wrap items-center gap-2"
            >
              {children}
              <span className="ms-auto flex flex-wrap gap-2" data-slot="prompt-template-main">
                {showPreview && (
                  <Button
                    variant="ghost"
                    size={size}
                    disabled={disabled}
                    aria-expanded={open}
                    aria-controls={open ? previewId : undefined}
                    onClick={() => setOpen(!open)}
                  >
                    {labels.preview}
                  </Button>
                )}
                <Button type="submit" size={size} disabled={disabled} loading={pending}>
                  {labels.use}
                </Button>
              </span>
            </div>
            {open && showPreview && (
              <section
                id={previewId}
                data-slot="prompt-template-preview"
                className="wrap-anywhere max-h-60 overflow-y-auto whitespace-pre-wrap rounded-md border border-border bg-muted px-3 py-2 text-sm leading-relaxed"
                // A box that scrolls has to be reached with the keyboard.
                // biome-ignore lint/a11y/noNoninteractiveTabindex: see above.
                tabIndex={0}
                aria-label={labels.preview}
              >
                {text ??
                  parts.map((part, index) => {
                    const gap = part.type === "gap" ? gaps.get(part.name) : undefined;
                    // biome-ignore lint/suspicious/noArrayIndexKey: a part is known by its place.
                    if (gap) return <Echo key={index} gap={gap} />;
                    // biome-ignore lint/suspicious/noArrayIndexKey: see above.
                    return part.type === "text" && <span key={index}>{part.text}</span>;
                  })}
              </section>
            )}
          </>
        ),
      },
      ref,
    );
  },
);
