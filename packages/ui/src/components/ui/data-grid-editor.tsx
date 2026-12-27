"use client";

import { cn } from "cn";
import { type FocusEvent, type KeyboardEvent, useCallback, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { keepInside } from "../../lib/data-grid-look.js";
import type { GridEditorProps } from "../../lib/data-grid-store.js";
import { formatDecimal, parseDecimal } from "../../lib/decimal-text.js";

export interface UseGridEditorOptions extends Pick<GridEditorProps, "onCommit" | "onCancel"> {
  /** What the editor holds now. */
  read: () => unknown;
  /** Up and Down end the edit too, for somebody who only types one value after the other. Default `false`. */
  arrows?: boolean | undefined;
}

/** For the field of an editor. */
export interface GridEditorKeys {
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
}

/**
 * The keys of an editor in a Data Grid: Enter and Tab end it with the new value and go on, with Shift the other
 * way, Escape leaves the old one, and a click elsewhere keeps the new one. It ends once, whatever comes together.
 */
export function useGridEditor({
  read,
  arrows = false,
  onCommit,
  onCancel,
}: UseGridEditorOptions): GridEditorKeys {
  const isOver = useRef(false);
  const commit = (move: Parameters<typeof onCommit>[1]) => {
    if (isOver.current) return;
    isOver.current = true;
    onCommit(read(), move);
  };
  return {
    onKeyDown(event) {
      const { key, shiftKey, nativeEvent } = event;
      // The Enter that ends a word in Japanese, Chinese or Korean. Safari says so by the old number alone.
      if (nativeEvent.isComposing || nativeEvent.keyCode === 229) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const [there, back] =
        key === "Tab"
          ? (["next", "previous"] as const)
          : key === "Enter"
            ? (["down", "up"] as const)
            : [];
      const isUp = arrows && key === "ArrowUp";
      if (key !== "Escape" && !there && !isUp && !(arrows && key === "ArrowDown")) return;
      // No form is sent by it, and no dialog around the grid closes.
      event.preventDefault();
      event.stopPropagation();
      if (key === "Escape") {
        isOver.current = true;
        onCancel();
      } else commit(there ? (shiftKey ? back : there) : isUp ? "up" : "down");
    },
    onBlur({ currentTarget }) {
      // Another window has come in front, and people come back.
      const page = currentTarget.getRootNode() as Document | ShadowRoot;
      if (page.activeElement === currentTarget) return;
      commit("stay");
    },
  };
}

export interface GridFieldEditorProps extends GridEditorProps {
  /** The value as people write it. */
  write: (value: unknown) => string;
  /** What they have written, as a value. */
  read: (text: string) => unknown;
  /** Which keys a phone shows. Default: letters. */
  inputMode?: "decimal" | "numeric" | "email" | "tel" | "url" | undefined;
}

/** One line to write in, for an editor of your own: say how a value is written and how it is read. */
export function GridFieldEditor({
  value,
  firstKey,
  label,
  error,
  describedBy,
  column,
  write,
  read,
  ...props
}: GridFieldEditorProps) {
  // A field of one line swallows the ends of lines, and would make one word of the last of one and the first of the next.
  const [began] = useState(() => firstKey ?? write(value).replace(/[\r\n]+/g, " "));
  const [text, setText] = useState(began);
  const isTyped = firstKey !== undefined;
  const keys = useGridEditor({
    ...props,
    // Looked at and left as it was: it stays the very same value.
    read: () => (!isTyped && text === began ? value : read(text)),
    arrows: isTyped,
  });
  const input = useRef<HTMLInputElement | null>(null);
  // The browsers don't agree on where the caret is in a field that has the focus from the start.
  const toEnd = useCallback((field: HTMLInputElement | null) => {
    input.current = field;
    if (!field) return;
    // First, or the browser would scroll to where it was.
    keepInside(field);
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, []);
  // It grows with the text.
  useIsomorphicLayoutEffect(() => {
    if (input.current) keepInside(input.current);
  }, [text]);
  return (
    <input
      ref={toEnd}
      data-slot="data-grid-editor"
      aria-label={label}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      autoComplete="off"
      inputMode={props.inputMode}
      value={text}
      onChange={(event) => setText(event.target.value)}
      {...keys}
      className={cn(
        // Over the cells beside it while the text is longer than the cell.
        "field-sizing-content absolute inset-y-0 start-0 z-5 h-full min-w-full max-w-sm cursor-text select-text bg-background px-2 text-base text-foreground outline-2 outline-ring -outline-offset-2 md:text-sm",
        column.align === "end" && "text-end tabular-nums",
        column.align === "center" && "text-center",
      )}
    />
  );
}

const asText = (value: unknown) => String(value ?? "");

/** One line of text. */
export function GridTextEditor(props: GridEditorProps) {
  return <GridFieldEditor {...props} write={asText} read={(text) => text} />;
}

/**
 * A number as the reader's language writes it: "1.234,5" in German. What can't be read as one stays as it was typed,
 * and the grid marks it. An emptied field is `null`.
 */
export function GridNumberEditor(props: GridEditorProps) {
  const { column, locale } = props;
  return (
    <GridFieldEditor
      {...props}
      inputMode="decimal"
      write={(value) => GridNumberEditor.write(value, column, locale)}
      read={(text) => GridNumberEditor.parse(text, column, locale)}
    />
  );
}
GridNumberEditor.write = (value: unknown, _: unknown, locale?: Intl.LocalesArgument) =>
  formatDecimal(asText(value), { locale, useGrouping: false }) || asText(value);
GridNumberEditor.parse = (text: string, _: unknown, locale?: Intl.LocalesArgument) => {
  if (!text.trim()) return null;
  const plain = parseDecimal(text, locale);
  return plain === null ? text : Number(plain);
};
GridNumberEditor.misread = (value: unknown) =>
  typeof value === "string" && value.trim() ? "number" : undefined;
