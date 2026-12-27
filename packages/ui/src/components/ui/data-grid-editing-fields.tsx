"use client";

import { cn } from "cn";
import { type KeyboardEvent, type ReactNode, useCallback, useRef, useState } from "react";
import { keepInside } from "../../lib/data-grid-look.js";
import type { GridEditorProps } from "../../lib/data-grid-store.js";
import { formatDate, parseTypedDate } from "../../lib/date-format.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { dayInZone, type QueryOption } from "../../lib/query-conditions.js";
import { safeUrl } from "../../lib/safe-url.js";
import { columnField, type DataColumn } from "../../lib/table-model.js";
import { Checkbox } from "./checkbox.js";
import { GridFieldEditor, useGridEditor } from "./data-grid-editor.js";

const asText = (value: unknown) => String(value ?? "");
const isEmpty = (value: unknown) => value === null || value === undefined || value === "";
/** Over the cell while somebody writes in it, as the field for text is. */
const over =
  "absolute start-0 top-0 z-5 min-w-full bg-background px-2 text-base text-foreground outline-2 outline-ring -outline-offset-2 md:text-sm";

/** What is written of a day in the field, and read back from it: "12/24/2026". */
const digits = { year: "numeric", month: "2-digit", day: "2-digit" } as const;

/**
 * A day, as "2026-12-24" in your rows. People type it as they are used to: "24/12", "24 Dec" or "24122026". What is
 * no day stays as it was typed, and the grid marks it. An emptied field is `null`.
 */
export function GridDateEditor(props: GridEditorProps) {
  const { column, locale } = props;
  return (
    <GridFieldEditor
      {...props}
      write={(value) => GridDateEditor.write(value, column, locale)}
      read={(text) => GridDateEditor.parse(text, column, locale)}
    />
  );
}
GridDateEditor.write = (value: unknown, _: unknown, locale?: Intl.LocalesArgument) =>
  isPlainDate(value) ? formatDate(value, { locale, parts: digits }) : asText(value);
GridDateEditor.parse = (text: string, _: unknown, locale?: Intl.LocalesArgument) => {
  if (!text.trim()) return null;
  return parseTypedDate(text, { locale, today: dayInZone(new Date(), undefined) }).value ?? text;
};
GridDateEditor.draw = (value: unknown, _: unknown, locale?: Intl.LocalesArgument): ReactNode => (
  <bdi suppressHydrationWarning>
    {isPlainDate(value) ? formatDate(value, { locale }) : asText(value)}
  </bdi>
);
GridDateEditor.misread = (value: unknown) =>
  isEmpty(value) || isPlainDate(value) ? undefined : "date";

/** Several lines. Enter ends it as in any other cell, and Shift or Alt with Enter begins a new line. */
export function GridLongTextEditor({
  value,
  firstKey,
  label,
  error,
  describedBy,
  ...props
}: GridEditorProps) {
  // As it was then: another value may come while somebody only reads this one.
  const [began] = useState(() => asText(value));
  const [text, setText] = useState(firstKey ?? began);
  const { onKeyDown, onBlur } = useGridEditor({
    ...props,
    read: () => (text === began ? value : text),
  });
  const toEnd = useCallback((field: HTMLTextAreaElement | null) => {
    if (!field) return;
    keepInside(field);
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, []);
  return (
    <textarea
      ref={toEnd}
      data-slot="data-grid-editor"
      aria-label={label}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      autoComplete="off"
      rows={4}
      value={text}
      onChange={(event) => setText(event.target.value)}
      onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key !== "Enter" || !(event.shiftKey || event.altKey)) return onKeyDown(event);
        if (event.shiftKey) return;
        // The browser makes no line of it by itself.
        event.preventDefault();
        const field = event.currentTarget;
        field.setRangeText("\n", field.selectionStart, field.selectionEnd, "end");
        setText(field.value);
      }}
      onBlur={onBlur}
      className={cn(over, "field-sizing-content max-h-60 w-72 max-w-sm resize-none py-1.5")}
    />
  );
}

const listOf = (value: unknown): unknown[] =>
  Array.isArray(value)
    ? value
    : asText(value)
        .split(",")
        .map((word) => word.trim())
        .filter(Boolean);

/** A list of words, each of them once. People write commas between them. */
export function GridTagsEditor(props: GridEditorProps) {
  return <GridFieldEditor {...props} write={GridTagsEditor.write} read={GridTagsEditor.parse} />;
}
GridTagsEditor.write = (value: unknown) => listOf(value).join(", ");
GridTagsEditor.parse = (text: string): unknown => [...new Set(listOf(text))];
GridTagsEditor.draw = (value: unknown): ReactNode => (
  // One line of them, which ends at the edge of the cell. Somebody who is there sees all.
  <span data-slot="data-grid-tags" className="flex gap-1 group-focus-within/cell:flex-wrap">
    {listOf(value).map((word) => (
      <bdi
        key={asText(word)}
        data-slot="data-grid-tag"
        className="shrink-0 rounded-sm bg-muted px-1.5 text-foreground outline-1 outline-transparent -outline-offset-1"
      >
        {asText(word)}
      </bdi>
    ))}
  </span>
);

/** An address, which the cell links to. One that would run a script is never a link, and is marked. */
export function GridLinkEditor(props: GridEditorProps) {
  return <GridFieldEditor {...props} inputMode="url" write={asText} read={GridLinkEditor.parse} />;
}
GridLinkEditor.parse = (text: string) => text.trim();
const linkOf = (value: unknown) => safeUrl(asText(value), { relative: false });
GridLinkEditor.draw = (value: unknown): ReactNode => {
  const link = linkOf(value);
  const text = asText(value);
  return link ? (
    <a
      data-slot="data-grid-link"
      href={link.href}
      target="_blank"
      rel="noreferrer"
      className="text-primary underline underline-offset-4 focus-visible:outline-hidden"
    >
      <bdi>{text}</bdi>
    </a>
  ) : (
    <bdi>{text}</bdi>
  );
};
GridLinkEditor.misread = (value: unknown) => (isEmpty(value) || linkOf(value) ? undefined : "link");

/** Yes or no, to be pressed at any time. Space ticks it while somebody is on the cell. */
export function GridCheckboxEditor({
  value,
  onCommit,
  label,
  error,
  describedBy,
}: GridEditorProps) {
  return (
    // Around the box the cell itself can be pressed, which goes there and changes nothing.
    <span data-slot="data-grid-check" className="flex justify-center px-2">
      <Checkbox
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        checked={value === true}
        onCheckedChange={(checked) => onCommit(checked)}
        className="relative after:absolute after:-inset-1.5 after:content-['']"
      />
    </span>
  );
}
GridCheckboxEditor.always = true;
// As spreadsheets write it.
GridCheckboxEditor.write = (value: unknown) =>
  typeof value === "boolean" ? String(value).toUpperCase() : asText(value);
GridCheckboxEditor.parse = (text: string) => {
  const word = text.trim().toLowerCase();
  if (["true", "yes", "1", "x"].includes(word)) return true;
  return ["false", "no", "0", ""].includes(word) ? false : text;
};
GridCheckboxEditor.misread = (value: unknown) =>
  isEmpty(value) || typeof value === "boolean" ? undefined : "boolean";

const none: readonly QueryOption[] = [];
const optionsOf = (column: DataColumn<unknown>) => columnField(column)?.options ?? none;
const labelOf = (value: unknown, column: DataColumn<unknown>) =>
  optionsOf(column).find((option) => option.value === value)?.label ?? asText(value);

/**
 * One of the choices that the column's `filter` has as its `options`. Letters go to the choice that begins with them.
 * Emptied, the cell holds `null`.
 */
export function GridSelectEditor({
  value,
  firstKey,
  label,
  error,
  describedBy,
  column,
  ...props
}: GridEditorProps) {
  const options = optionsOf(column);
  const begins = (word: string | undefined) => {
    const start = word?.toLocaleLowerCase();
    return options.find(({ label }) => start && label.toLocaleLowerCase().startsWith(start))?.value;
  };
  // As it was then: another value may come while somebody only looks at this one.
  const [began] = useState(() => asText(value));
  const [chosen, setChosen] = useState(() => begins(firstKey) ?? began);
  /** The word that somebody began with. The browser hasn't seen its first letter. */
  const word = useRef({ text: firstKey ?? "", at: 0 });
  const { onKeyDown, onBlur } = useGridEditor({
    ...props,
    read: () => (chosen === began ? value : chosen),
  });
  const toFocus = useCallback((field: HTMLSelectElement | null) => {
    if (!field) return;
    word.current.at = performance.now();
    keepInside(field);
    field.focus();
  }, []);
  const isKnown = options.some((option) => option.value === began);
  return (
    <select
      ref={toFocus}
      data-slot="data-grid-editor"
      aria-label={label}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      value={chosen}
      onChange={(event) => setChosen(event.target.value)}
      onKeyDown={(event: KeyboardEvent<HTMLSelectElement>) => {
        const { key } = event;
        const { text, at } = word.current;
        const now = performance.now();
        const longer = text && [...key].length === 1 && now - at < 1000 ? text + key : "";
        word.current = { text: longer, at: now };
        const next = begins(longer);
        if (next === undefined) return onKeyDown(event);
        event.preventDefault();
        setChosen(next);
      }}
      onBlur={onBlur}
      className={cn(over, "h-full cursor-default [&_option]:bg-popover")}
    >
      {/* What the cell holds and nobody can choose. It stays until something else is chosen. */}
      {!isKnown && <option value={began}>{began}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
GridSelectEditor.write = labelOf;
GridSelectEditor.parse = (text: string, column: DataColumn<unknown>): unknown => {
  const word = text.trim().toLocaleLowerCase();
  const named = optionsOf(column).find(({ label, value }) =>
    [label, value].some((name) => name.toLocaleLowerCase() === word),
  );
  return named ? named.value : text || null;
};
GridSelectEditor.draw = (value: unknown, column: DataColumn<unknown>): ReactNode => (
  <bdi>{labelOf(value, column)}</bdi>
);
GridSelectEditor.misread = (value: unknown, column: DataColumn<unknown>) =>
  isEmpty(value) || optionsOf(column).some((option) => option.value === value)
    ? undefined
    : "choice";
