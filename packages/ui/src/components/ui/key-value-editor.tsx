"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { LockIcon, LockOpenIcon, Trash2Icon } from "lucide-react";
import {
  type ClipboardEvent,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  memo,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { FieldGroupInput, useFieldGroup } from "../../hooks/use-field-group.js";
import { useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { type FieldLook, type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { fieldName } from "../../lib/form-data.js";
import { letterOf } from "../../lib/key-letter.js";
import {
  isEmptyPair,
  mergePairs,
  nameKey,
  parseEnv,
  parseHeaders,
  wrongNames,
} from "../../lib/key-value-editor-pairs.js";
import { EyeToggleIcon } from "../icons/slash-toggle-icons.js";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "./autocomplete.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";

/** One row of a KeyValueEditor. */
export interface KeyValuePair {
  /** Tells the row from the others and stays with it. A row that people add gets one by itself. */
  id: string;
  /** The name, such as "PORT". */
  key: string;
  value: string;
  /** With `secrets="optional"`: whether the value shows as dots. */
  secret?: boolean | undefined;
  /** The server has a value and keeps it to itself. The row says "Set", and `value` is empty. */
  locked?: boolean | undefined;
  /** With `switches`: the row stays in the list and isn't to be used. */
  off?: boolean | undefined;
}

/** What has changed the list. */
export interface KeyValueEditorChange {
  reason: "edit" | "paste" | "remove" | "undo";
}

/** The words that the editor writes itself. `name` is the name in a row, or "row 3" while it has none. */
export interface KeyValueEditorLabels {
  /** A row without a name. Default `"row 3"`. */
  row: (number: number) => string;
  /** Names a field for a name. Default `"Name, row 3"`. */
  keyInRow: (label: string, number: number) => string;
  /** Names a field for a value. Default `"Value of PORT"`. Not `valueOf`, which every object has. */
  valueIn: (label: string, name: string) => string;
  /** Default `"Show value of PORT"`. */
  show: (name: string) => string;
  /** Default `"Hide value of PORT"`. */
  hide: (name: string) => string;
  /** The button with a lock, which is pressed while the value is a secret. Default `"Keep PORT secret"`. */
  secret: (name: string) => string;
  /** The checkbox before a row, with `switches`. Default `"Use PORT"`. */
  use: (name: string) => string;
  /** In place of a locked value. Default `"Set"`. */
  set: string;
  /** The button beside that. Default `"Replace"`. */
  replace: string;
  /** The whole name of that button. Default `"Replace value of PORT"`. */
  replaceValue: (name: string) => string;
  /** In the empty field that comes then. Default `"New value"`. */
  newValue: string;
  /** Default `"Remove PORT"`. */
  remove: (name: string) => string;
  /** In the place of the row that has gone. Default `"PORT removed"`. */
  removed: (name: string) => string;
  /** Default `"3 added, 1 updated, 2 lines left out"`. */
  pasted: (counts: KeyValueEditorCounts) => string;
  /** Default `"Undo"`. */
  undo: string;
  /** Said when a row is back. Default `"PORT is back"`. */
  returned: (name: string) => string;
  /** Said when a paste is taken back. Default `"Paste undone"`. */
  unpasted: string;
  /** At a name that two rows have. Default `"PORT is there twice"`. */
  twice: (name: string) => string;
  /** At a value without a name. Default `"Enter a name"`. */
  missing: string;
  /** Below a list that is full. Default `"10 at most"`. */
  atMost: (max: number) => string;
  /** In a list without a row that can't be changed. Default `"None"`. */
  none: string;
}

/** What came of a paste. */
export interface KeyValueEditorCounts {
  added: number;
  /** Rows that were there and have another value now. */
  updated: number;
  /** Lines that hold no pair, and pairs that had no room. */
  skipped: number;
}

const english: KeyValueEditorLabels = {
  row: (number) => `row ${number}`,
  keyInRow: (label, number) => `${label}, row ${number}`,
  valueIn: (label, name) => `${label} of ${name}`,
  show: (name) => `Show value of ${name}`,
  hide: (name) => `Hide value of ${name}`,
  secret: (name) => `Keep ${name} secret`,
  use: (name) => `Use ${name}`,
  set: "Set",
  replace: "Replace",
  replaceValue: (name) => `Replace value of ${name}`,
  newValue: "New value",
  remove: (name) => `Remove ${name}`,
  removed: (name) => `${name} removed`,
  pasted: ({ added, updated, skipped }) =>
    [
      (added > 0 || updated === 0) && `${added} added`,
      updated > 0 && `${updated} updated`,
      skipped > 0 && `${skipped} ${skipped === 1 ? "line" : "lines"} left out`,
    ]
      .filter(Boolean)
      .join(", "),
  undo: "Undo",
  returned: (name) => `${name} is back`,
  unpasted: "Paste undone",
  twice: (name) => `${name} is there twice`,
  missing: "Enter a name",
  atMost: (max) => `${max} at most`,
  none: "None",
};

export interface KeyValueEditorOwnProps {
  /** The pairs, in the order in which they show. The empty row at the end isn't one of them. */
  value?: readonly KeyValuePair[] | undefined;
  /** The pairs at the start, and after a reset of the form. Default none. */
  defaultValue?: readonly KeyValuePair[] | undefined;
  /** Called with all pairs at each change. One that was emptied but isn't the last stays among them. */
  onValueChange?: ((value: KeyValuePair[], details: KeyValueEditorChange) => void) | undefined;
  /** What a name is called, above the fields and in their names. Default `"Name"`. */
  keyLabel?: string | undefined;
  /** What a value is called. Default `"Value"`. */
  valueLabel?: string | undefined;
  /** Says why a name can't be used, or nothing. Asked once somebody has left the name. */
  validateKey?:
    | ((key: string, pairs: readonly KeyValuePair[]) => string | null | undefined)
    | undefined;
  /**
   * Which values show as dots: none, those that people mark with a lock, or all. A button shows one
   * at a time. Default `"none"`.
   */
  secrets?: "none" | "optional" | "all" | undefined;
  /**
   * Puts a checkbox before each row, to leave it out for a while without losing it. Such a pair has
   * `off`, and nothing is wrong with its name. Default `false`.
   */
  switches?: boolean | undefined;
  /**
   * Whether a name may be there more than once, as in an address: `?tag=a&tag=b`. A paste then adds every
   * pair, and changes none. Default `false`.
   */
  repeats?: boolean | undefined;
  /** Names to choose from. Others can be typed as well. */
  suggestions?: readonly string[] | undefined;
  /**
   * How a text is read that is pasted into a name: as a .env file, as HTTP headers, or not at all.
   * With `"headers"`, capitals make no difference between two names. Default `"env"`.
   */
  parse?: "env" | "headers" | false | undefined;
  /** Whether Enter begins a new line in a value. Default `false`: only a paste brings lines. */
  multiline?: boolean | undefined;
  /** How many pairs there can be. */
  max?: number | undefined;
  /** The height of the fields: `sm` is 32px and `md` 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The name of the list in a form's data: a pair is sent as `name[0].key` and `name[0].value`. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Whether it can be read but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Whether it is out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The words, in English unless you give others. */
  labels?: Partial<KeyValueEditorLabels> | undefined;
}

export type KeyValueEditorProps = KeyValueEditorOwnProps &
  Omit<PartProps<"div">, keyof KeyValueEditorOwnProps | "children">;

type Pairs = readonly KeyValuePair[];
type Part = "key" | "value" | "remove";

/** A change that can be taken back, and where the list says so. */
interface Notice {
  /** Stands before the row with this number. */
  index: number;
  text: string;
  /** What is said when it is taken back. */
  back: string;
  /** Leaves alone whatever else has changed since. */
  undo: (pairs: Pairs) => KeyValuePair[];
  /** The row that comes back and gets the focus then. Without one, the empty one at the end does. */
  focus?: string | undefined;
}

const none: Pairs = [];
const noNames: readonly string[] = [];
const idsOf = (pairs: Pairs) => pairs.map(({ id }) => id).join("\n");
const isSamePairs = (a: Pairs, b: Pairs) => a === b || JSON.stringify(a) === JSON.stringify(b);
const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

const corner = {
  topEnd:
    "@md/pairs:rounded-se-(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md)))",
  bottomStart:
    "@md/pairs:rounded-es-(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md)))",
};
/** Name and value stand below each other, and beside each other where there is room. */
const grid =
  "grid grid-cols-[minmax(0,1fr)_auto] @md/pairs:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]";
const joined = {
  key: cn(
    "relative rounded-b-none focus-within:z-1 focus-visible:z-1 has-aria-invalid:z-1 aria-invalid:z-1",
    "@md/pairs:rounded-e-none",
    corner.bottomStart,
  ),
  value: cn(
    "relative col-start-1 -mt-px rounded-t-none border-t-input focus-within:z-1",
    "@md/pairs:col-start-auto @md/pairs:-ms-px @md/pairs:mt-0 @md/pairs:rounded-s-none @md/pairs:border-s-input",
    corner.topEnd,
  ),
};
/** Room for the checkbox before a row. */
const switched = "relative ps-7";
/** The one that nobody has written in yet. */
const quiet = "border-dashed bg-transparent shadow-none";
/** As wide as the button that isn't there, so that the fields of all rows end at one line. */
const gap = "size-(--glowyx-button-height-sm,var(--glowyx-control-sm,--spacing(8)))";
const noSpelling = {
  autoCapitalize: "none",
  autoComplete: "off",
  autoCorrect: "off",
  spellCheck: false,
} as const;

/** The words of a row. */
interface RowTexts {
  key: string;
  value: string;
  /** What the empty row says while nothing stands above it. */
  keyHint: string | undefined;
  valueHint: string | undefined;
  show: string;
  hide: string;
  secret: string;
  use: string;
  set: string;
  replace: string;
  replaceValue: string;
  newValue: string;
  remove: string;
}

/** They stay the same in every render. */
interface RowActions {
  edit: (id: string, change: Partial<KeyValuePair>) => void;
  /** The name is done, or with `row` all of the row. */
  leave: (id: string, row?: boolean) => void;
  /** Whether it was more than a text for the field. */
  paste: (id: string, text: string, replacesAll: boolean) => boolean;
  remove: (id: string) => void;
  /** The names that no other row has. */
  offer: (id: string) => string[];
}

interface RowProps {
  pair: KeyValuePair;
  texts: RowTexts;
  error: string | undefined;
  errorId: string;
  /** What its fields are called in the form, if it is sent. */
  sent: string | undefined;
  isDraft: boolean;
  secrets: "none" | "optional" | "all";
  hasSwitch: boolean;
  hasSuggestions: boolean;
  multiline: boolean;
  size: "sm" | "md";
  variant: FieldLook;
  form: string | undefined;
  readOnly: boolean;
  disabled: boolean;
  actions: RowActions;
}

const isSameObject = (a: object, b: object) => {
  const [before, after] = [a, b] as Record<string, unknown>[];
  return (
    before === after ||
    (Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every((key) => Object.is(before?.[key], after?.[key])))
  );
};

/** A letter that is typed draws its own row again, whatever new objects the page makes for the others. */
const isSameRow = (a: RowProps, b: RowProps) =>
  isSameObject(a.pair, b.pair) &&
  isSameObject(a.texts, b.texts) &&
  isSameObject({ ...a, pair: 0, texts: 0 }, { ...b, pair: 0, texts: 0 });

const pastedText = (event: ClipboardEvent) =>
  event.clipboardData.getData("text").replace(/\r\n?/g, "\n");

const Row = memo(function Row({
  pair,
  texts,
  error,
  errorId,
  sent,
  isDraft,
  secrets,
  hasSwitch,
  hasSuggestions,
  multiline,
  size,
  variant,
  form,
  readOnly,
  disabled,
  actions,
}: RowProps): ReactElement {
  const { id, key: name, value, locked = false } = pair;
  const isOff = hasSwitch && pair.off === true;
  const row = useRef<HTMLLIElement>(null);
  const [isShown, setShown] = useState(false);
  // The server's value counts until a new one is typed, and again when that is deleted.
  const [wasLocked, setWasLocked] = useState(locked);
  const [isReplacing, setReplacing] = useState(false);
  if (locked && !wasLocked) setWasLocked(true);
  // It stays an area as long as somebody writes in it, also with one line left.
  const [wasArea, setWasArea] = useState(false);
  const hasLines = /[\r\n]/.test(value);
  if (hasLines && !wasArea) setWasArea(true);

  const isSecret =
    secrets === "all" || (secrets === "optional" && pair.secret === true) || wasLocked;
  const isHidden = isSecret && !isShown;
  const isArea = !isHidden && (multiline || hasLines || wasArea);
  const isSet = locked && !isReplacing;
  const canChange = !readOnly && !disabled;
  const text = fieldClasses.text[size];
  const pad = fieldClasses.padding[size];

  /** Set when another element takes the place of the value's field: where the caret goes in it. */
  const caret = useRef<number | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (caret.current === null) return;
    const field = row.current?.querySelector<HTMLInputElement>("[data-part=value]");
    field?.focus();
    if (!field?.matches("button")) field?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  const changeValue = (next: string) => {
    if (wasLocked) setReplacing(true);
    actions.edit(id, wasLocked ? { value: next, locked: next === "" } : { value: next });
  };

  const nameProps = {
    ...noSpelling,
    "data-part": "key",
    "aria-label": texts.key,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
    placeholder: texts.keyHint,
    form,
    onBlur: () => actions.leave(id),
    onKeyDown: (event: KeyboardEvent) => {
      // It may send the form.
      if (event.key === "Enter" && !event.nativeEvent.isComposing) actions.leave(id);
    },
    onPaste: (event: ClipboardEvent<HTMLInputElement>) => {
      const { selectionStart, selectionEnd, value: before } = event.currentTarget;
      const replacesAll = selectionStart === 0 && selectionEnd === before.length;
      if (canChange && actions.paste(id, pastedText(event), replacesAll)) event.preventDefault();
    },
  };
  const nameClasses = cn(
    joined.key,
    "font-mono @md/pairs:placeholder:text-transparent",
    isDraft && quiet,
    isOff && "text-muted-foreground",
  );

  const valueProps = {
    ...noSpelling,
    "data-part": "value",
    "aria-label": texts.value,
    value,
    form,
    disabled,
    placeholder: locked ? texts.newValue : texts.valueHint,
    onPaste: (event: ClipboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const pasted = pastedText(event).replace(/\n+$/, "");
      // An input would join the lines, and a key of several lines would be wrong without a word.
      if (isArea || !canChange || !pasted.includes("\n")) return;
      event.preventDefault();
      const start = event.currentTarget.selectionStart ?? value.length;
      const end = event.currentTarget.selectionEnd ?? start;
      changeValue(value.slice(0, start) + pasted + value.slice(end));
      caret.current = start + pasted.length;
    },
    onBlur: () => {
      setReplacing(false);
      setWasArea(hasLines);
    },
  };
  const valueClasses = cn(
    "min-w-0 flex-1 rounded-[inherit] border-0 bg-transparent outline-none",
    isOff ? "text-muted-foreground" : "text-foreground",
    "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
    fieldClasses.typing,
    text,
    pad,
    isDraft && "@md/pairs:placeholder:text-transparent",
  );

  return (
    <li
      ref={row}
      data-slot="key-value-editor-row"
      data-row={id}
      data-draft={isDraft ? "" : undefined}
      className={cn(grid, "min-w-0", hasSwitch && switched)}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) actions.leave(id, true);
      }}
    >
      {hasSwitch && !isDraft && (
        <BaseField.Root render={contentsOnly}>
          <span
            data-slot="key-value-editor-switch"
            className="absolute start-0 top-0 flex h-(--pairs-row) items-center"
          >
            <Checkbox
              aria-label={texts.use}
              checked={!isOff}
              onCheckedChange={(checked) => actions.edit(id, { off: !checked })}
              disabled={disabled}
              readOnly={readOnly}
              className="relative after:absolute after:-inset-2 after:content-['']"
            />
          </span>
        </BaseField.Root>
      )}
      {hasSuggestions ? (
        // The Field around it belongs to the whole list: without one of its own this would take it.
        <BaseField.Root render={contentsOnly}>
          <Suggested
            value={name}
            disabled={disabled}
            readOnly={readOnly}
            offer={() => actions.offer(id)}
            onValueChange={(next, isChosen) => {
              actions.edit(id, { key: next });
              if (isChosen) actions.leave(id);
            }}
          >
            <AutocompleteInput
              {...nameProps}
              size={size}
              variant={variant === "page" ? undefined : variant}
              className={cn(
                "[&_input]:font-mono @md/pairs:[&_input]:placeholder:text-transparent",
                nameClasses,
              )}
            />
          </Suggested>
        </BaseField.Root>
      ) : (
        <input
          {...nameProps}
          data-slot="key-value-editor-key"
          value={name}
          onChange={(event) => actions.edit(id, { key: event.target.value })}
          disabled={disabled}
          readOnly={readOnly}
          className={cn(
            fieldClasses.box,
            text,
            fieldClasses.typing,
            fieldClasses.states,
            fieldClasses.height[size],
            pad,
            fieldVariants[variant],
            nameClasses,
          )}
        />
      )}
      <div
        data-slot="key-value-editor-value"
        data-readonly={readOnly ? "" : undefined}
        className={cn(
          fieldClasses.box,
          fieldClasses.frameStates,
          "flex items-center",
          isArea ? "h-auto" : fieldClasses.height[size],
          fieldVariants[variant],
          joined.value,
          isArea && corner.bottomStart,
          disabled &&
            "cursor-(--glowyx-cursor-disabled,not-allowed) opacity-50 forced-colors:border-[GrayText] forced-colors:text-[GrayText] forced-colors:opacity-100",
          isDraft && quiet,
        )}
      >
        {isSet ? (
          <span
            data-slot="key-value-editor-set"
            className={cn(
              "relative flex min-w-0 flex-1 items-center gap-2 text-muted-foreground forced-colors:text-inherit",
              text,
              pad,
              canChange && "pe-1",
            )}
          >
            <LockIcon
              aria-hidden="true"
              data-slot="key-value-editor-set-icon"
              className="size-3.5 shrink-0"
            />
            <span
              data-slot="key-value-editor-set-name"
              className="sr-only"
            >{`${texts.value}:`}</span>{" "}
            <span
              data-slot="key-value-editor-set-text"
              // Where the word has no room beside its button, the lock stands for it.
              className="min-w-0 truncate @max-[12rem]/pairs:sr-only"
            >
              {texts.set}
            </span>
          </span>
        ) : isArea ? (
          <textarea
            {...valueProps}
            data-slot="key-value-editor-area"
            readOnly={readOnly}
            rows={Math.min(8, Math.max(multiline ? 2 : 1, value.split("\n").length))}
            onChange={(event) => changeValue(event.target.value)}
            className={cn(valueClasses, "block resize-none py-2")}
          />
        ) : (
          <input
            {...valueProps}
            data-slot="key-value-editor-input"
            type={isHidden ? "password" : "text"}
            // With "off" a browser may still put somebody's own password for the page into it.
            autoComplete={isHidden ? "new-password" : "off"}
            // It holds one line, and would lose the ends of the others.
            readOnly={readOnly || hasLines}
            data-1p-ignore=""
            data-lpignore="true"
            onChange={(event) => changeValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Escape" || !locked) return;
              event.stopPropagation();
              setReplacing(false);
              caret.current = 0;
            }}
            className={cn(valueClasses, "h-full py-1 [&::-ms-clear]:hidden [&::-ms-reveal]:hidden")}
          />
        )}
        {isSet && canChange && (
          <Button
            variant="ghost"
            size="sm"
            data-part="value"
            data-slot="key-value-editor-replace"
            aria-label={texts.replaceValue}
            className={cn("me-1.5 h-7 shrink-0 px-2.5", size === "sm" && "me-1 h-6")}
            onClick={() => {
              setReplacing(true);
              caret.current = 0;
            }}
          >
            {texts.replace}
          </Button>
        )}
        {isSecret && !locked && !isDraft && (
          <Button
            variant="ghost"
            size="icon-xs"
            data-slot="key-value-editor-show"
            aria-label={isShown ? texts.hide : texts.show}
            disabled={disabled}
            className={cn(
              "me-1.5 shrink-0 text-muted-foreground",
              isArea && "mt-1.5 self-start",
              size === "sm" && "me-1",
              isArea && size === "sm" && "mt-1",
            )}
            onClick={() => setShown(!isShown)}
          >
            <EyeToggleIcon on={isShown} />
          </Button>
        )}
      </div>
      {!readOnly && (
        <div
          data-slot="key-value-editor-buttons"
          className="col-start-2 row-start-1 flex h-(--pairs-row) items-center ps-1 @md/pairs:col-start-3"
        >
          {secrets === "optional" &&
            (isDraft ? (
              <span data-slot="key-value-editor-gap" className={gap} />
            ) : (
              <Button
                variant="ghost"
                size="icon-sm"
                data-slot="key-value-editor-secret"
                aria-label={texts.secret}
                aria-pressed={isSecret}
                // What the server keeps to itself is a secret already.
                disabled={disabled || wasLocked}
                className="text-muted-foreground aria-pressed:text-foreground"
                onClick={() => {
                  setShown(false);
                  actions.edit(id, { secret: !pair.secret });
                }}
              >
                {isSecret ? <LockIcon aria-hidden="true" /> : <LockOpenIcon aria-hidden="true" />}
              </Button>
            ))}
          {isDraft ? (
            <span data-slot="key-value-editor-gap" className={gap} />
          ) : (
            <Button
              variant="ghost"
              size="icon-sm"
              data-part="remove"
              data-slot="key-value-editor-remove"
              aria-label={texts.remove}
              disabled={disabled}
              className="text-muted-foreground"
              onClick={(event) => {
                // The second click of two would meet what has come in the place of the row.
                if (event.detail <= 1) actions.remove(id);
              }}
            >
              <Trash2Icon aria-hidden="true" />
            </Button>
          )}
        </div>
      )}
      {error && (
        <p
          id={errorId}
          data-slot="key-value-editor-error"
          className="col-span-full m-0 pt-1 pb-1.5 text-destructive text-sm wrap-break-word forced-colors:font-semibold"
        >
          {error}
        </p>
      )}
      {sent && (
        <>
          <Sent name={`${sent}.key`} value={name.trim()} form={form} disabled={disabled} />
          {locked ? (
            <Sent name={`${sent}.id`} value={id} form={form} disabled={disabled} />
          ) : (
            <Sent name={`${sent}.value`} value={value} form={form} disabled={disabled} />
          )}
          {secrets === "optional" && isSecret && (
            <Sent name={`${sent}.secret`} value="true" form={form} disabled={disabled} />
          )}
          {isOff && <Sent name={`${sent}.off`} value="true" form={form} disabled={disabled} />}
        </>
      )}
    </li>
  );
}, isSameRow);

function Sent(props: {
  name: string;
  value: string;
  form: string | undefined;
  disabled: boolean;
}): ReactElement {
  return <input type="hidden" {...props} />;
}

/** A name with suggestions, which are looked up when somebody comes to the field. */
function Suggested({
  value,
  onValueChange,
  offer,
  disabled,
  readOnly,
  children,
}: {
  value: string;
  onValueChange: (value: string, isChosen: boolean) => void;
  offer: () => string[];
  disabled: boolean;
  readOnly: boolean;
  children: ReactNode;
}): ReactElement {
  const [names, setNames] = useState(noNames);
  return (
    <Autocomplete
      items={names}
      value={value}
      onValueChange={(next, { reason }) => {
        if (names.length === 0) setNames(offer());
        onValueChange(next, reason === "item-press");
      }}
      onOpenChange={(open) => {
        if (open) setNames(offer());
      }}
      openOnInputClick
      disabled={disabled}
      readOnly={readOnly}
    >
      {children}
      <AutocompleteContent>
        <AutocompleteList>
          {(name: string) => (
            <AutocompleteItem key={name} value={name} className="font-mono">
              {name}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}

/**
 * A list of names with their values, such as environment variables, headers or labels. A whole .env
 * file or a block of headers can be pasted into any name, and an empty row at the end waits for the
 * next pair. In a Field it is one control: one label, one error.
 */
export const KeyValueEditor = forwardRef<HTMLDivElement, KeyValueEditorProps>(
  function KeyValueEditor(
    {
      value: valueProp,
      defaultValue = none,
      onValueChange,
      keyLabel = "Name",
      valueLabel = "Value",
      validateKey,
      secrets = "none",
      switches = false,
      repeats = false,
      suggestions = noNames,
      parse = "env",
      multiline = false,
      max = Number.POSITIVE_INFINITY,
      size = "md",
      variant,
      name,
      form,
      readOnly = false,
      disabled: ownDisabled = false,
      labels,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...english, ...labels };
    const uid = useId();
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(forwardedRef, root);
    const { announce, region } = useAnnounce();
    const inherited = useContext(FieldVariantContext);

    /** What takes the focus when the page is asked for the list as a whole. */
    const target = useRef<HTMLElement | null>(null);
    const [resets, setResets] = useState(0);
    const [pairs, setPairs] = useResetValue<Pairs>(resets, valueProp, defaultValue, isSamePairs);
    const isHeader = parse === "headers";
    const check = { isHeader, repeats, validateKey, missing: words.missing, twice: words.twice };
    const allWrong = wrongNames(pairs, check);
    const [first] = allWrong.values();
    const group = useFieldGroup({
      // Never a value: it is written into the page.
      value: pairs.map(({ key }) => key.trim()),
      name: noNames,
      message: first ?? "",
      disabled: ownDisabled,
      readOnly,
      form,
      focusRef: target,
    });
    const { disabled } = group;

    // ---- The rows: the pairs, and an empty one that becomes a pair with its first letter.

    const [draft, setDraft] = useState({ id: `${uid}-0`, count: 0 });
    if (pairs.some(({ id }) => id === draft.id)) {
      setDraft({ id: `${uid}-${draft.count + 1}`, count: draft.count + 1 });
    }
    const isFull = pairs.length >= max;
    const hasDraft = !readOnly && !isFull && !(disabled && pairs.length > 0);
    const rows = hasDraft ? [...pairs, { id: draft.id, key: "", value: "" }] : pairs;

    const [notice, setNotice] = useState<Notice | null>(null);
    /** The ids of the pairs as the last change left them. */
    const [asked, setAsked] = useState("");
    // An owner may refuse a change, or show another list by now: there is nothing to take back then.
    const isNoted = notice !== null && !readOnly && idsOf(pairs) === asked;
    // Another pair may have taken the place of the one that has gone.
    const canUndo = !disabled && !(isFull && notice?.focus !== undefined);
    /** Whether nothing was written since. */
    const isFresh = useRef(false);
    /** The row whose name is being written. */
    const [writing, setWriting] = useState<string | null>(null);
    if (group.resets !== resets) {
      setResets(group.resets);
      setNotice(null);
      setWriting(null);
    }
    const wrong = wrongNames(pairs, { ...check, skip: writing });
    /**
     * What waits for a mouse button to come up again. A name is left as soon as another button is
     * pressed, and a message would push that one away before the click.
     */
    const held = useRef<(() => void)[] | null>(null);
    useEffect(() => {
      const page = root.current?.ownerDocument;
      const press = () => {
        held.current ??= [];
      };
      const release = () => {
        const waiting = held.current ?? [];
        held.current = null;
        setTimeout(() => {
          for (const settle of waiting) settle();
        });
      };
      page?.addEventListener("mousedown", press, true);
      page?.addEventListener("mouseup", release, true);
      page?.addEventListener("dragend", release, true);
      return () => {
        page?.removeEventListener("mousedown", press, true);
        page?.removeEventListener("mouseup", release, true);
        page?.removeEventListener("dragend", release, true);
      };
    }, []);

    const made = useRef(0);
    /** What takes the focus once a change is on the page. */
    const wanted = useRef<{ id: string; part: Part } | null>(null);

    const change = (next: readonly KeyValuePair[], reason: KeyValueEditorChange["reason"]) => {
      const kept = [...next];
      // An emptied row at the end is the empty row again, with whatever has the focus in it.
      for (let last = kept.at(-1); last && isEmptyPair(last); last = kept.at(-1)) {
        const { id } = last;
        setDraft((before) => ({ ...before, id }));
        kept.pop();
      }
      if (!isNoted) setNotice(null);
      setAsked(idsOf(kept));
      onValueChange?.(kept, { reason });
      setPairs(kept);
    };

    const edit = useStableCallback((id: string, to: Partial<KeyValuePair>) => {
      const next = rows.map((row) => (row.id === id ? { ...row, ...to } : row));
      const row = next.find((each) => each.id === id);
      if (to.key !== undefined || row?.key.trim() === "") setWriting(id);
      isFresh.current = false;
      change(next, "edit");
    });

    const leave = useStableCallback((id: string, isRow = false) => {
      const row = pairs.find((each) => each.id === id);
      const trimmed = row?.key.trim() ?? "";
      if (row && trimmed !== row.key) edit(id, { key: trimmed });
      // Somebody may begin with the value, and write the name after it.
      if (!isRow && !trimmed) return;
      const settle = () => setWriting((now) => (now === id ? null : now));
      if (held.current) held.current.push(settle);
      else settle();
    });

    const paste = useStableCallback((id: string, text: string, replacesAll: boolean) => {
      if (!parse) return false;
      const read = isHeader ? parseHeaders : parseEnv;
      const { pairs: found, skipped } = read(text, repeats);
      const at = rows.findIndex((row) => row.id === id);
      const row = rows[at];
      const [only] = found;
      if (!row || !only) return false;
      if (found.length === 1) {
        // One pair in the middle of a name is a text like any other.
        if (!replacesAll) return false;
        const isElsewhere =
          !repeats &&
          pairs.some(
            (each) => each !== row && nameKey(each.key, isHeader) === nameKey(only.key, isHeader),
          );
        if (!isElsewhere && !isEmptyPair(row)) {
          edit(id, { ...only, locked: false });
          leave(id);
          return true;
        }
      }
      const isEmpty = isEmptyPair(row);
      const { added, changed, over, ...merged } = mergePairs(pairs, isEmpty ? at : at + 1, found, {
        isHeader,
        repeats,
        room: max - pairs.length + (isEmpty && at < pairs.length ? 1 : 0),
        empty: isEmpty ? id : undefined,
        newId: () => {
          made.current += 1;
          return `${uid}-p${made.current}`;
        },
      });
      const counts = { added: added.size, updated: changed.length, skipped: skipped + over };
      setWriting(null);
      change(merged.rows, "paste");
      setNotice({
        index: isEmpty ? at : at + 1,
        text: words.pasted(counts),
        back: words.unpasted,
        undo: (now) =>
          now
            .filter((each) => !added.has(each.id))
            .map((each) => changed.find((old) => old.id === each.id) ?? each),
      });
      isFresh.current = true;
      announce(words.pasted(counts));
      return true;
    });

    const remove = useStableCallback((id: string) => {
      const index = pairs.findIndex((each) => each.id === id);
      const pair = pairs[index];
      if (!pair) return;
      const called = pair.key.trim() || words.row(index + 1);
      const next = pairs[index + 1] ?? pairs[index - 1];
      wanted.current = { id: next?.id ?? draft.id, part: next ? "remove" : "key" };
      change(
        pairs.filter((each) => each !== pair),
        "remove",
      );
      setNotice({
        index,
        text: words.removed(called),
        back: words.returned(called),
        undo: (now) => [...now.slice(0, index), pair, ...now.slice(index)],
        focus: id,
      });
      isFresh.current = true;
      announce(words.removed(called));
    });

    const undo = () => {
      if (!notice) return;
      wanted.current = { id: notice.focus ?? "", part: "key" };
      change(notice.undo(pairs), "undo");
      announce(notice.back);
      setNotice(null);
    };

    const offer = useStableCallback((id: string) => {
      if (repeats) return [...suggestions];
      const taken = new Set(
        pairs.filter((each) => each.id !== id).map(({ key }) => nameKey(key, isHeader)),
      );
      return suggestions.filter((each) => !taken.has(nameKey(each, isHeader)));
    });

    const actions = useMemo(
      (): RowActions => ({ edit, leave, paste, remove, offer }),
      [edit, leave, paste, remove, offer],
    );

    // ---- What follows a change, once it is on the page.

    const list = useRef<HTMLUListElement>(null);
    const partOf = (id: string, part: Part) => {
      const all = [...(list.current?.children ?? [])] as HTMLElement[];
      const row = all.find((each) => each.dataset.row === id);
      return row?.querySelector<HTMLInputElement>(`[data-part=${part}]`);
    };
    useIsomorphicLayoutEffect(() => {
      const [id = rows[0]?.id ?? ""] = allWrong.keys();
      target.current = partOf(id, "key") ?? null;
      if (!wanted.current) return;
      const { id: to, part } = wanted.current;
      const element = partOf(to, part) ?? partOf(rows.at(-1)?.id ?? "", "key");
      wanted.current = null;
      element?.focus();
    });

    // What was typed before React was there stands in the page, and React doesn't know of it.
    useIsomorphicLayoutEffect(() => {
      let hasTyped = false;
      const typed = rows.map((row, index) => {
        const fields = list.current?.children[index];
        const key = fields?.querySelector<HTMLInputElement>("[data-part=key]")?.value ?? row.key;
        const field = fields?.querySelector<HTMLInputElement>("[data-part=value]");
        const isField = field && !field.matches("button") && !field.readOnly;
        // A field writes the ends of its lines in its own way.
        const isTyped = isField && field.value !== row.value.replace(/\r\n?/g, "\n");
        const next = { ...row, key, value: isTyped ? field.value : row.value };
        if (isSameObject(next, row)) return row;
        hasTyped = true;
        return next;
      });
      if (hasTyped) change(typed, "edit");
    }, []);

    const undoByKey = useStableCallback((event: KeyboardEvent<HTMLElement>) => {
      group.rootProps.onKeyDown(event);
      // The browser knows nothing of a paste that was made into rows, or of a row that has gone.
      const isUndo = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
      if (!isUndo || letterOf(event) !== "z" || !isFresh.current) return;
      if (!isNoted || !canUndo) return;
      event.preventDefault();
      undo();
    });

    // ---- The look.

    let number = 0;
    const said = isNoted && (
      <li
        data-slot="key-value-editor-notice"
        className="flex min-h-(--pairs-row) min-w-0 flex-wrap items-center gap-x-2 text-muted-foreground text-sm"
      >
        <span data-slot="key-value-editor-notice-text" className="min-w-0 wrap-anywhere">
          {notice.text}
        </span>
        <Button
          variant="link"
          size="sm"
          data-slot="key-value-editor-undo"
          disabled={!canUndo}
          className="px-1"
          onClick={undo}
        >
          {words.undo}
        </Button>
      </li>
    );

    return usePart(
      "div",
      "key-value-editor",
      cn(
        "@container/pairs relative flex w-full min-w-0 flex-col gap-1.5 text-foreground [contain-intrinsic-inline-size:min(16rem,75vw)]",
        size === "sm"
          ? "[--pairs-row:var(--glowyx-control-sm,--spacing(8))]"
          : "[--pairs-row:var(--glowyx-control-md,--spacing(10))]",
      ),
      {
        ...mergeProps<"div">(
          {
            ...group.rootProps,
            onKeyDown: undoByKey,
          },
          props as object,
        ),
        children: (
          <>
            <div
              aria-hidden="true"
              data-slot="key-value-editor-heads"
              className={cn(
                grid,
                "hidden text-muted-foreground text-xs @md/pairs:grid forced-colors:text-inherit",
                switches && switched,
              )}
            >
              <span>{keyLabel}</span>
              <span>{valueLabel}</span>
              {!readOnly && (
                <span data-slot="key-value-editor-gaps" className="flex h-0 ps-1">
                  <span data-slot="key-value-editor-gap" className={gap} />
                  {secrets === "optional" && (
                    <span data-slot="key-value-editor-gap" className={gap} />
                  )}
                </span>
              )}
            </div>
            <ul
              ref={list}
              // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets
              role="list"
              data-slot="key-value-editor-list"
              className="m-0 flex min-w-0 list-none flex-col gap-(--glowyx-key-value-editor-gap,--spacing(3)) p-0 @md/pairs:gap-(--glowyx-key-value-editor-gap,--spacing(1.5))"
            >
              {rows.map((pair, index) => {
                const called = pair.key.trim() || words.row(index + 1);
                const isSent = name !== undefined && !isEmptyPair(pair);
                const isDraft = index === pairs.length;
                const texts: RowTexts = {
                  key: words.keyInRow(keyLabel, index + 1),
                  value: words.valueIn(valueLabel, called),
                  keyHint: isDraft ? keyLabel : undefined,
                  valueHint: isDraft ? valueLabel : undefined,
                  show: words.show(called),
                  hide: words.hide(called),
                  secret: words.secret(called),
                  use: words.use(called),
                  set: words.set,
                  replace: words.replace,
                  replaceValue: words.replaceValue(called),
                  newValue: words.newValue,
                  remove: words.remove(called),
                };
                return (
                  <Fragment key={pair.id}>
                    {notice?.index === index && said}
                    <Row
                      pair={pair}
                      texts={texts}
                      error={wrong.get(pair.id)}
                      errorId={`${uid}-error-${index}`}
                      sent={isSent ? fieldName([name, number++]) : undefined}
                      isDraft={isDraft}
                      secrets={secrets}
                      hasSwitch={switches}
                      hasSuggestions={suggestions.length > 0}
                      multiline={multiline}
                      size={size}
                      variant={variant ?? inherited}
                      form={form}
                      readOnly={readOnly}
                      disabled={disabled}
                      actions={actions}
                    />
                  </Fragment>
                );
              })}
              {notice && notice.index >= rows.length && said}
            </ul>
            {rows.length === 0 && (
              <p data-slot="key-value-editor-none" className="m-0 text-muted-foreground text-sm">
                {words.none}
              </p>
            )}
            {isFull && !readOnly && (
              <p data-slot="key-value-editor-limit" className="m-0 text-muted-foreground text-xs">
                {words.atMost(max)}
              </p>
            )}
            <FieldGroupInput {...group.inputProps} />
            {region}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-size": size },
    );
  },
);
