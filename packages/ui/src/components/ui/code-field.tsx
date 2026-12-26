"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  memo,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";

/** Something wrong in the text. Lines and columns count from 1. */
export interface CodeFieldProblem {
  line: number;
  column?: number | undefined;
  /** What is wrong, without the line: "a comma is missing". */
  message: string;
  /** A short name that stays the same in every language, to translate by. `jsonRules` gives one. */
  code?: string | undefined;
}

export interface CodeFieldOwnProps {
  /** The text, when you keep it yourself. */
  value?: string | undefined;
  /** The text at the start, and after a reset of the form. Default `""`. */
  defaultValue?: string | undefined;
  /** Runs at each change, with the text. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Finds what is wrong. Runs after a pause in the typing and on leaving the field. */
  validate?: ((text: string) => readonly CodeFieldProblem[]) | undefined;
  /** Tidies the text on leaving the field, unless `validate` found something. */
  format?: ((text: string, tabSize: number) => string) | undefined;
  /** Colours the text. It must give back every character, in the same order and the same font. */
  highlight?: ((text: string) => ReactNode) | undefined;
  /** Shows a number before each line. Default `true`. */
  lineNumbers?: boolean | undefined;
  /** How many spaces Tab adds, and how wide a tab is. Default `2`. */
  tabSize?: number | undefined;
  /** Breaks a long line instead of scrolling sideways. Default `false`. */
  wrap?: boolean | undefined;
  /** The height without text, in lines. Default `5`. */
  minRows?: number | undefined;
  /** The height from which it scrolls, in lines. Default `20`. */
  maxRows?: number | undefined;
  /** The size of the text: 12, 13 or 14px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** How to leave the field by keys: read after its name, and shown once Tab has indented. Default "Tab indents while you write. Press Escape, then Tab to leave." */
  hint?: string | undefined;
  /** The text of a problem below the field. Default: "Line 4: a comma is missing". */
  problemLabel?: ((problem: CodeFieldProblem) => string) | undefined;
  /** Said when there are more than five problems. Default: "3 more". */
  moreLabel?: ((count: number) => string) | undefined;
  /** Styles the whole: the frame and the messages below it. */
  className?: string | undefined;
}

/** Every attribute of a textarea but its rows and columns. */
export type CodeFieldProps = Omit<
  ComponentPropsWithoutRef<"textarea">,
  "rows" | "cols" | "children" | keyof CodeFieldOwnProps
> &
  CodeFieldOwnProps;

/** How long people have to stop before the text is checked, in milliseconds. */
const PAUSE = 500;
/** Beyond this many characters the text has one colour. */
const LONGEST = 100_000;
/** So many problems are listed; the others have only their mark. */
const LISTED = 5;

/** Letters of these change with their neighbours, which a colour that ends between them would undo. */
const joins =
  /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}\p{Script=Mongolian}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}]/u;

// Whole pixels, so that a hundred lines in a row are as high as a hundred lines by themselves. iOS
// zooms into a field whose text is under 16px, so a small screen and a finger both get 16px.
const textSizes: Record<FieldSize, string> = {
  sm: "sm:[--code-text:0.75rem] sm:[--code-leading:1.125rem]",
  md: "sm:[--code-text:0.8125rem] sm:[--code-leading:1.25rem]",
  lg: "sm:[--code-text:0.875rem] sm:[--code-leading:1.375rem]",
};

/** What decides where a letter stands. The same for every layer, or they would drift apart. */
const letters =
  "m-0 px-3 py-2 text-start font-mono font-normal text-(length:--code-text)/(--code-leading) tracking-normal [font-variant-ligatures:none] [tab-size:var(--code-tab)] [word-spacing:0]";

/** Where a line of text begins and ends that has the place `at` in it. */
const lineStart = (text: string, at: number) => text.lastIndexOf("\n", at - 1) + 1;
const lineEnd = (text: string, at: number) => {
  const end = text.indexOf("\n", at);
  return end < 0 ? text.length : end;
};

/** Puts `insert` in the place of a part of the text, and then selects from `start` to `end`. */
function replaceText(
  element: HTMLTextAreaElement,
  [from, to]: [number, number],
  insert: string,
  start: number,
  end = start,
) {
  if (element.value.slice(from, to) === insert) return;
  element.setSelectionRange(from, to);
  let done = false;
  try {
    // Out of date by name, and still the only way for a page to change a text so that undo knows it.
    done = element.ownerDocument.execCommand(insert ? "insertText" : "delete", false, insert);
  } catch {
    // It is gone from this browser, and the way below works without undo.
  }
  if (!done) {
    element.setRangeText(insert, from, to, "end");
    element.dispatchEvent(new Event("input", { bubbles: true }));
  }
  element.setSelectionRange(start, end);
}

/** Where a letter of a line is drawn. No browser says that of a textarea, so the line below it is asked. */
function placeIn(line: Element, column: number): DOMRect {
  const letters = line.lastElementChild ?? line;
  const walker = document.createTreeWalker(letters, NodeFilter.SHOW_TEXT);
  let left = column;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const { length } = node as Text;
    if (left <= length) {
      const range = document.createRange();
      range.setStart(node, left);
      const [place] = range.getClientRects?.() ?? [];
      if (place) return place;
      break;
    }
    left -= length;
  }
  // An empty line: where its first letter would be.
  const { left: start, top, height } = letters.getBoundingClientRect();
  return new DOMRect(start + 12, top, 0, height);
}

/** Scrolls the frame just so far that a place is in it, and not under the numbers. */
function reveal(frame: HTMLElement, place: DOMRect, gutter: number) {
  const box = frame.getBoundingClientRect();
  const top = box.top + frame.clientTop + 8;
  const bottom = top - 16 + frame.clientHeight;
  const left = box.left + frame.clientLeft + gutter + 12;
  const right = box.left + frame.clientLeft + frame.clientWidth - 12;
  if (place.bottom > bottom) frame.scrollTop += place.bottom - bottom;
  else if (place.top < top) frame.scrollTop += place.top - top;
  if (place.right > right) frame.scrollLeft += place.right - right;
  else if (place.left < left) frame.scrollLeft += place.left - left;
}

/** Tab, or Shift+Tab with `back`. */
function indent(element: HTMLTextAreaElement, tabSize: number, back: boolean) {
  const { value: text, selectionStart: start, selectionEnd: end } = element;
  // A text with tabs goes on with tabs.
  const unit = /^\t/m.test(text) ? "\t" : " ".repeat(tabSize);
  const from = lineStart(text, start);
  if (start === end && !back) {
    const added = unit === "\t" ? unit : unit.slice((start - from) % tabSize);
    replaceText(element, [start, end], added, start + added.length);
    return;
  }
  // A selection that ends before the first letter of a line doesn't mean that line.
  const to = lineEnd(text, end > start && text[end - 1] === "\n" ? end - 1 : end);
  const before = text.slice(from, to).split("\n");
  const after = before.map((line) => {
    if (back) return line.replace(new RegExp(`^(?:\t| {1,${tabSize}})`), "");
    return line && unit + line;
  });
  const first = (after[0] as string).length - (before[0] as string).length;
  const joined = after.join("\n");
  const grown = joined.length - (to - from);
  const newStart = first > 0 && start === from ? start : Math.max(from, start + first);
  replaceText(element, [from, to], joined, newStart, Math.max(newStart, end + grown));
}

/** The part of a wrong line that gets the wave: the word at the column, or all but the indent. */
function markOf(line: string, column: number | undefined): [number, number] {
  const start = line.length - line.trimStart().length;
  if (column === undefined) return [start, line.trimEnd().length];
  const at = Math.min(Math.max(column - 1, 0), line.length);
  const word = /^(?:[\p{L}\p{N}_$.-]+|\S)/u.exec(line.slice(at))?.[0];
  if (word) return [at, at + word.length];
  // Something is missing at the end: the last thing before it. Only the beginning of a word is tried:
  // a line can be one text of many thousand letters.
  const last = line.slice(0, at).trimEnd();
  const [mark = ""] = /(?<![\p{L}\p{N}_$.-])[\p{L}\p{N}_$.-]+$|\S$/u.exec(last) ?? [];
  return [last.length - mark.length, last.length];
}

interface LineProps {
  number: number;
  text: string;
  numbers: boolean;
  current: boolean;
  wrong: boolean;
  column: number | undefined;
}

/** One line of the layer that gives the field its size, with what is drawn behind the letters. */
const Line = memo(function Line({ number, text, numbers, current, wrong, column }: LineProps) {
  const [from, to] = wrong ? markOf(text, column) : [text.length, text.length];
  return (
    <div
      data-slot="code-field-line"
      data-current={current ? "" : undefined}
      data-wrong={wrong ? "" : undefined}
      className="glowyx group/line flex min-h-(--code-leading) group-focus-within/code-field:data-current:bg-[color-mix(in_oklab,var(--primary)_7%,transparent)]"
    >
      {numbers && (
        <span
          data-slot="code-field-number"
          // Over the text, which goes under it on its way to the left.
          className="sticky start-0 z-20 flex w-(--code-gutter) shrink-0 select-none items-start justify-end gap-1.5 pe-2.5 text-muted-foreground text-xs/(--code-leading) tabular-nums group-focus-within/code-field:group-data-current/line:text-foreground"
        >
          {wrong && (
            <span className="glowyx mt-[calc((var(--code-leading)-0.375rem)/2)] me-auto ms-2 size-1.5 rounded-full bg-destructive forced-colors:bg-[Mark]" />
          )}
          {number}
        </span>
      )}
      <span className={cn("glowyx min-w-0 flex-1 whitespace-[inherit]", letters, "py-0")}>
        <span className="glowyx invisible">{text.slice(0, from)}</span>
        {to > from && (
          <span
            data-slot="code-field-mark"
            className="text-transparent underline decoration-1 decoration-destructive decoration-wavy underline-offset-[3px] [text-decoration-skip-ink:none] forced-color-adjust-none"
          >
            {text.slice(from, to)}
          </span>
        )}
        <span className="glowyx invisible">{text.slice(to)}</span>
      </span>
    </div>
  );
});

/**
 * A text field for JSON, CSS or a formula. Under the textarea lies a copy of its text that gives the
 * field its size, its line numbers and its colours, so typing, undo and everything else is the
 * browser's own. `ref` and every other prop go to the textarea.
 */
export const CodeField = forwardRef<HTMLTextAreaElement, CodeFieldProps>(function CodeField(
  {
    value,
    defaultValue = "",
    onValueChange,
    validate,
    format,
    highlight,
    lineNumbers = true,
    tabSize = 2,
    wrap = false,
    minRows = 5,
    maxRows = 20,
    size = "md",
    variant,
    hint = "Tab indents while you write. Press Escape, then Tab to leave.",
    problemLabel = ({ line, message }) => `Line ${line}: ${message}`,
    moreLabel = (count) => `${count} more`,
    className,
    readOnly,
    disabled,
    onKeyDown,
    onSelect,
    onFocus,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const inherited = useContext(FieldVariantContext);
  const id = useId();
  const areaId = props.id ?? `${id}-text`;
  const area = useRef<HTMLTextAreaElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const { key, ref: resetRef } = useFormReset<HTMLTextAreaElement>();
  const ref = useMergedRefs(area, resetRef, forwardedRef);
  const { announce, region } = useAnnounce();
  const [kept, setText] = useResetValue(key, value, defaultValue);
  // As the browser keeps it, or every place after a line end would be wrong by one.
  const text = kept.replace(/\r\n?/g, "\n");
  const lines = useMemo(() => text.split("\n"), [text]);

  const [problems, setProblems] = useState<readonly CodeFieldProblem[]>(
    () => validate?.(text) ?? [],
  );
  const [current, setCurrent] = useState(0);
  const [showsHint, setShowsHint] = useState(false);

  /** Whether the text has changed since it was checked. */
  const unchecked = useRef(false);
  const given = useRef("");
  // The browser and the Field hold back a form with a text that is wrong.
  const report = (message: string) => {
    // A Field puts the messages of its own `validate` there as well. A field that is disabled or
    // read-only has a message and doesn't say so.
    const said = area.current?.validationMessage;
    if (message || !said || said === given.current) {
      area.current?.setCustomValidity(message);
    }
    given.current = message;
  };
  /** Says what is wrong to the form alone, or with `show` below the field too. */
  const check = useStableCallback((show: boolean): boolean => {
    const found = validate?.(text) ?? [];
    const first = found[0] ? problemLabel(found[0]) : "";
    report(first);
    if (!show) return !first;
    if (first && unchecked.current) announce(first);
    unchecked.current = false;
    setProblems((was) => (was.length || found.length ? found : was));
    return !first;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text is what is checked
  useEffect(() => {
    const timer = setTimeout(check, unchecked.current ? PAUSE : 0, true);
    return () => clearTimeout(timer);
  }, [text, check]);

  const change = (next: string) => {
    unchecked.current = true;
    // Nobody is wrong while they are still writing. The marks stay until the text is checked again.
    if (given.current) report("");
    setText(next);
    onValueChange?.(next);
  };

  const tidy = useStableCallback(() => {
    const element = area.current;
    // Back in the field already, or another window has the focus and will give it back.
    if (!element || (element.getRootNode() as Document | ShadowRoot).activeElement === element) {
      return;
    }
    if (!check(true) || !format || readOnly || !text.trim()) return;
    const next = format(text, tabSize);
    if (next !== text) change(next);
  });
  /** Whether a mouse button is down, and whether the text waits for it to come up. */
  const mouse = useRef({ down: false, waits: false });
  const tidies = validate !== undefined || format !== undefined;
  useEffect(() => {
    if (!tidies) return;
    const onMouse = ({ type }: Event) => {
      const { waits } = mouse.current;
      mouse.current = { down: type === "mousedown", waits: false };
      // After the click, too.
      if (waits) setTimeout(tidy);
    };
    document.addEventListener("mousedown", onMouse, true);
    document.addEventListener("mouseup", onMouse, true);
    return () => {
      document.removeEventListener("mousedown", onMouse, true);
      document.removeEventListener("mouseup", onMouse, true);
    };
  }, [tidies, tidy]);

  /** Whether the next Tab leaves the field: after Escape, and for people who only come by. */
  const leaves = useRef(false);
  const pressed = useRef(false);

  const handleKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || readOnly || event.nativeEvent.isComposing) return;
    const { key: name, currentTarget: element } = event;
    const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
    if (name === "Escape") {
      // The first one is for this field: a dialog around it would close with the text in it.
      if (!leaves.current) event.stopPropagation();
      leaves.current = true;
      setShowsHint(true);
    } else if (name === "Tab" && plain && !leaves.current) {
      event.preventDefault();
      indent(element, tabSize, event.shiftKey);
      setShowsHint(true);
    } else if (!/^(Tab|Shift|Control|Alt|Meta)$/.test(name)) {
      leaves.current = false;
      setShowsHint(false);
      if (name !== "Enter" || !plain || event.shiftKey) return;
      const { selectionStart: start, selectionEnd: end, value: now } = element;
      const space = /^[ \t]+/.exec(now.slice(lineStart(now, start), start))?.[0];
      if (!space) return;
      event.preventDefault();
      replaceText(element, [start, end], `\n${space}`, start + 1 + space.length);
    }
  };

  /** Goes with the caret, which the browser does before the field has grown by a new line. */
  const follow = useStableCallback(() => {
    const element = area.current;
    const frame = element?.closest<HTMLElement>("[data-slot=code-field-frame]");
    if (!element || !frame || !element.matches(":focus")) return;
    const { selectionDirection, selectionStart, selectionEnd, value: now } = element;
    const at = selectionDirection === "backward" ? selectionStart : selectionEnd;
    const row = now.slice(0, at).split("\n").length - 1;
    setCurrent(row);
    const drawn = layer.current?.children[row];
    if (!drawn) return;
    const number = lineNumbers ? drawn.firstElementChild?.getBoundingClientRect().width : 0;
    reveal(frame, placeIn(drawn, at - lineStart(now, at)), number ?? 0);
  });
  const later = useRef(0);
  const followTwice = useCallback(() => {
    follow();
    // Firefox may scroll after that, to where the caret was before.
    cancelAnimationFrame(later.current);
    later.current = requestAnimationFrame(follow);
  }, [follow]);
  useIsomorphicLayoutEffect(followTwice, [text, followTwice]);
  useEffect(() => () => cancelAnimationFrame(later.current), []);

  const goTo = ({ line, column = 1 }: CodeFieldProblem) => {
    const row = Math.min(Math.max(line, 1), lines.length) - 1;
    const before = lines.slice(0, row).reduce((sum, each) => sum + each.length + 1, 0);
    const at = before + Math.min(Math.max(column, 1) - 1, (lines[row] as string).length);
    pressed.current = true;
    area.current?.focus({ preventScroll: true });
    pressed.current = false;
    leaves.current = false;
    area.current?.setSelectionRange(at, at);
    const drawn = layer.current?.children[row];
    const mark = drawn?.querySelector("[data-slot=code-field-mark]") ?? drawn;
    mark?.scrollIntoView({ block: "nearest", inline: "nearest" });
    follow();
  };

  const isColoured = highlight !== undefined && text.length <= LONGEST && !joins.test(text);
  const colours = useMemo(
    () => (isColoured ? highlight?.(text) : undefined),
    [isColoured, highlight, text],
  );
  const wrong = new Map(problems.map((problem) => [problem.line, problem.column]));
  const look = variant ?? inherited;
  const spacing = wrap ? "whitespace-pre-wrap wrap-anywhere" : "whitespace-pre";
  const cell = "absolute inset-0 col-start-2 row-start-1";

  return (
    <div
      data-slot="code-field"
      className={cn("group/code-field relative flex w-full min-w-0 flex-col gap-1.5", className)}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a press beside the text, for the mouse alone */}
      <div
        data-slot="code-field-frame"
        data-readonly={readOnly ? "" : undefined}
        // A disabled text takes no focus, and people without a mouse want to read its end, too.
        {...(disabled && { tabIndex: 0, role: "group", "aria-labelledby": areaId })}
        // Code runs from left to right in every language.
        dir="ltr"
        className={cn(
          fieldClasses.box,
          fieldClasses.area,
          fieldClasses.frameStates,
          fieldVariants[look],
          "rounded-(--glowyx-code-field-radius,var(--glowyx-radius-field,--theme(--radius-md)))",
          "isolate cursor-text overflow-auto overscroll-x-contain [--code-leading:1.5rem] [--code-text:1rem]",
          textSizes[size],
          // After the sizes of a wide screen, which a tablet has as well.
          "pointer-coarse:[--code-leading:1.5rem] pointer-coarse:[--code-text:1rem]",
          "min-h-[calc(var(--code-min)*var(--code-leading)+1rem+2px)] max-h-[calc(var(--code-max)*var(--code-leading)+1rem+2px)]",
          "grid scroll-ps-(--code-gutter)",
          "has-[textarea:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[textarea:disabled]:opacity-50",
          "forced-colors:has-[textarea:disabled]:border-[GrayText] forced-colors:has-[textarea:disabled]:opacity-100",
          "[--code-bg:var(--field-bg)]",
          look === "plain" && "[--code-bg:var(--background)]",
        )}
        style={
          {
            "--code-min": minRows,
            "--code-max": Math.max(minRows, maxRows),
            "--code-tab": tabSize,
            "--code-gutter": lineNumbers
              ? `${Math.max(2, String(lines.length).length) * 0.5 + 1.75}rem`
              : "0px",
          } as CSSProperties
        }
        onPointerDown={(event) => {
          pressed.current = true;
          leaves.current = false;
          setShowsHint(false);
          if (!(event.target as Element).closest("[data-slot=code-field-number]")) return;
          event.preventDefault();
          area.current?.focus({ preventScroll: true });
        }}
        onMouseDown={(event) => {
          // Or the number would take the focus away again.
          if ((event.target as Element) !== area.current && event.target !== event.currentTarget) {
            event.preventDefault();
          }
        }}
      >
        <div
          className={cn(
            "glowyx relative grid min-h-full",
            wrap
              ? "grid-cols-[var(--code-gutter)_minmax(0,1fr)]"
              : "w-max min-w-full grid-cols-[var(--code-gutter)_1fr]",
          )}
        >
          {lineNumbers && (
            <div
              aria-hidden="true"
              data-slot="code-field-gutter"
              className="sticky start-0 z-10 col-start-1 row-start-1 border-border border-e bg-background [background-image:linear-gradient(var(--code-gutter-bg),var(--code-gutter-bg))] [--code-gutter-bg:color-mix(in_oklab,var(--code-bg)_96%,var(--foreground))] forced-colors:[background-image:none]"
            />
          )}
          <div
            ref={layer}
            aria-hidden="true"
            data-slot="code-field-lines"
            className={cn("col-span-2 col-start-1 row-start-1 min-w-0 py-2 font-mono", spacing)}
          >
            {lines.map((line, i) => (
              <Line
                // biome-ignore lint/suspicious/noArrayIndexKey: a line is its place
                key={i}
                number={i + 1}
                text={line}
                numbers={lineNumbers}
                current={i === current}
                wrong={wrong.has(i + 1)}
                column={wrong.get(i + 1)}
              />
            ))}
          </div>
          {isColoured && (
            <div
              aria-hidden="true"
              data-slot="code-field-colors"
              className={cn(
                cell,
                letters,
                spacing,
                "pointer-events-none select-none overflow-hidden text-foreground forced-colors:hidden",
              )}
            >
              {colours}
            </div>
          )}
          <BaseInput
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            // Base UI types these for an input; they are the textarea's, as rendered here.
            {...(props as BaseInput.Props)}
            {...(problems.length > 0 && { "aria-invalid": true })}
            id={areaId}
            ref={ref as Ref<HTMLInputElement>}
            data-slot="code-field-text"
            disabled={disabled}
            readOnly={readOnly}
            value={text}
            onValueChange={(next) => change(next)}
            className={cn(
              fieldClasses.typing,
              cell,
              letters,
              spacing,
              "size-full resize-none overflow-hidden rounded-none border-0 bg-transparent text-foreground caret-foreground outline-none",
              "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
              isColoured && "text-transparent",
            )}
            render={({ "aria-describedby": described, ...own }) => (
              <textarea
                {...(own as ComponentPropsWithoutRef<"textarea">)}
                wrap={wrap ? "soft" : "off"}
                aria-describedby={
                  [described, problems.length > 0 && `${id}-problems`, !readOnly && `${id}-hint`]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
              />
            )}
            onKeyDown={(event) => handleKey(event as unknown as KeyboardEvent<HTMLTextAreaElement>)}
            onSelect={(event) => {
              onSelect?.(event as never);
              followTwice();
            }}
            onFocus={(event) => {
              onFocus?.(event as never);
              leaves.current = !pressed.current;
              pressed.current = false;
            }}
            onBlur={(event) => {
              onBlur?.(event as never);
              leaves.current = false;
              pressed.current = false;
              setShowsHint(false);
              // A text that changes its height would take a button away from under a press.
              mouse.current.waits = mouse.current.down;
              if (mouse.current.down) check(false);
              else tidy();
            }}
          />
        </div>
      </div>
      {!readOnly && (
        <>
          <span hidden id={`${id}-hint`}>
            {hint}
          </span>
          {showsHint && hint && (
            <span
              aria-hidden="true"
              data-slot="code-field-hint"
              className="pointer-events-none absolute end-0 bottom-0 z-10 translate-y-[calc(100%+0.375rem)] rounded-md border border-border bg-popover px-2 py-1 text-popover-foreground text-xs shadow-sm"
            >
              {hint}
            </span>
          )}
        </>
      )}
      {problems.length > 0 && (
        <ul
          id={`${id}-problems`}
          data-slot="code-field-problems"
          className="m-0 flex list-none flex-col items-start gap-0.5 p-0 text-destructive text-sm"
        >
          {problems.slice(0, LISTED).map((problem, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: two problems may be alike in all
            <li key={i} className="glowyx max-w-full">
              <button
                type="button"
                disabled={disabled}
                data-slot="code-field-problem"
                className="cursor-(--glowyx-cursor-action,pointer) rounded-sm border-0 bg-transparent p-0 text-start text-inherit wrap-anywhere underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 disabled:hover:no-underline pointer-coarse:py-1.5 forced-colors:font-semibold"
                onClick={() => goTo(problem)}
              >
                {problemLabel(problem)}
              </button>
            </li>
          ))}
          {problems.length > LISTED && (
            <li className="glowyx text-muted-foreground">{moreLabel(problems.length - LISTED)}</li>
          )}
        </ul>
      )}
      {region}
    </div>
  );
});

const jsonMessages = {
  "comma-missing": "a comma is missing",
  "comma-extra": "the last comma is one too many",
  "colon-missing": "a colon is missing after the name",
  "value-missing": "a value is missing",
  "name-missing": "a name in double quotes is missing",
  "name-unquoted": "a name needs double quotes",
  "single-quotes": "JSON takes double quotes only",
  "string-open": "the closing quote is missing",
  "string-escape": "a character in this text needs another escape",
  comment: "JSON has no comments",
  number: "this number is written in a way that JSON doesn't know",
  word: "this word isn't a value; text needs double quotes",
  "brace-missing": "the closing } is missing",
  "bracket-missing": "the closing ] is missing",
  "wrong-bracket": "the brackets don't match",
  "after-end": "the text goes on after its end",
  unexpected: "this character doesn't belong here",
};
type JsonFault = keyof typeof jsonMessages;

const jsonSpace = /[ \t\r\n]*/y;
/**
 * Text, number, word, sign: whichever stands at this place, with the space before it left out. In
 * a text, all from the space on stands for itself but the quote and the backslash, says JSON.
 */
const jsonToken =
  /("[ !#-[\]-\u{10ffff}]*(?:\\(?:["\\/bfnrt]|u[\da-fA-F]{4})[ !#-[\]-\u{10ffff}]*)*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?![\w.+-])|(?:true|false|null)(?!\w))|[{}[\],:]/uy;

const opens = (piece: string) => piece === "{" || piece === "[";

/** What is wrong with a piece that isn't one of JSON's. */
function faultAt(rest: string, wantsName: boolean): JsonFault {
  if (rest[0] === '"') {
    return /^"(?:[^"\\\n]|\\.)*"/.test(rest) ? "string-escape" : "string-open";
  }
  if (rest[0] === "'") return "single-quotes";
  if (/^\/[/*]|^#/.test(rest)) return "comment";
  if (/^[\p{L}_$]/u.test(rest)) return wantsName ? "name-unquoted" : "word";
  return /^[-+.\d]/.test(rest) ? "number" : "unexpected";
}

/**
 * Reads JSON by itself: each browser words its errors in another way, and not all say where. Gives the
 * text back with one item on a line, each number and text exactly as it was written.
 */
function readJson(text: string, tabSize: number): { tidy: string } | [JsonFault, number] {
  /** What closes the objects and lists that are open. */
  const open: string[] = [];
  let wants: "value" | "name" | "colon" | "comma" | "nothing" = "value";
  let last = "";
  /** The end of the last piece. */
  let end = 0;
  let tidy = "";
  const newLine = () => `\n${" ".repeat(open.length * tabSize)}`;

  for (;;) {
    jsonSpace.lastIndex = end;
    jsonSpace.test(text);
    const at = jsonSpace.lastIndex;
    const closer = open[open.length - 1];
    if (at === text.length) {
      if (wants === "nothing") return { tidy };
      if (closer && (wants === "comma" || last === "," || opens(last))) {
        return [closer === "}" ? "brace-missing" : "bracket-missing", end];
      }
      return [wants === "colon" ? "colon-missing" : "value-missing", end];
    }
    if (wants === "nothing") return ["after-end", at];
    jsonToken.lastIndex = at;
    const found = jsonToken.exec(text);
    // Before what follows is looked at: the line with the gap is the one to mend.
    const startsValue = found ? found[1] || opens(found[0]) : /["'\p{L}\d-]/u.test(text.charAt(at));
    if (wants === "comma" && startsValue) return ["comma-missing", end];
    if (wants === "colon" && startsValue) return ["colon-missing", end];
    if (!found) return [faultAt(text.slice(at), wants === "name"), at];

    const piece = found[0];
    if (piece === "}" || piece === "]") {
      if (last === ",") return ["comma-extra", end - 1];
      if (piece !== closer) return ["wrong-bracket", at];
      const isEmpty = opens(last);
      if (wants !== "comma" && !isEmpty) {
        return [wants === "colon" ? "colon-missing" : "value-missing", end];
      }
      open.pop();
      tidy += (isEmpty ? "" : newLine()) + piece;
      wants = open.length ? "comma" : "nothing";
    } else if (piece === ",") {
      if (wants !== "comma") return [`${wants}-missing`, at];
      tidy += piece + newLine();
      wants = closer === "}" ? "name" : "value";
    } else if (piece === ":") {
      if (wants !== "colon") return [wants === "name" ? "name-missing" : "unexpected", at];
      tidy += ": ";
      wants = "value";
    } else {
      if (opens(last)) tidy += newLine();
      tidy += piece;
      if (wants === "name") {
        if (piece[0] !== '"') return ["name-unquoted", at];
        wants = "colon";
      } else if (opens(piece)) {
        open.push(piece === "{" ? "}" : "]");
        wants = piece === "{" ? "name" : "value";
      } else wants = open.length ? "comma" : "nothing";
    }
    last = piece;
    end = at + piece.length;
  }
}

/**
 * `validate` and `format` for JSON: `<CodeField {...jsonRules} />`. It finds the first thing that is
 * wrong and says it in the same words in every browser. An empty text is no error.
 */
export const jsonRules = {
  validate(text: string): CodeFieldProblem[] {
    if (!text.trim()) return [];
    const result = readJson(text, 0);
    if (!Array.isArray(result)) return [];
    const [code, at] = result;
    const before = text.slice(0, at).split("\n");
    return [
      {
        line: before.length,
        column: (before[before.length - 1] as string).length + 1,
        message: jsonMessages[code],
        code,
      },
    ];
  },
  format(text: string, tabSize = 2): string {
    const result = readJson(text, tabSize);
    return Array.isArray(result) ? text : result.tidy;
  },
};
