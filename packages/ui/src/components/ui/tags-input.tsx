"use client";

import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { useDirection } from "@base-ui/react/direction-provider";
import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type ComponentPropsWithoutRef,
  createContext,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsCut } from "../../hooks/use-is-cut.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type ChipTone, chipClasses } from "../../lib/chip-styles.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteItem,
  AutocompleteList,
  AutocompleteStatus,
} from "./autocomplete.js";
import { FormValue, type FormValueField } from "./form-value.js";

/** The words that the field says, for another language. */
export interface TagsInputLabels {
  /** The name of a tag's cross. Default "Remove Berlin". */
  remove: (tag: string) => string;
  /** The name of the box in which a tag is changed. Default "Edit Berlin". */
  edit: (tag: string) => string;
  /** The name of the button that removes all. Default "Remove all". */
  clear: string;
  /** What the keys do on a tag that can be edited. Default "Enter edits, Delete removes". */
  hint: string;
  /** Said after adding. Default "Berlin added", or "3 tags added". */
  added: (tags: readonly string[]) => string;
  /** Said after removing. Default "Berlin removed". */
  removed: (tag: string) => string;
  /** Said when all have gone. Default "All tags removed". */
  cleared: string;
  /** Said about a tag that is there already. Default "Berlin is there already". */
  duplicate: (tag: string) => string;
  /** Said about a tag that `validate` refuses, and the message of the Field. Default "ann@: No address". */
  invalid: (tag: string, reason: string) => string;
  /** Said when no more fit in. Default "5 of 5". */
  full: (max: number) => string;
  /** The reason of each tag over `max`, as after a paste. Default "At most 5". */
  tooMany: (max: number) => string;
}

/** Why the tags changed, and the event it came from. */
export interface TagsInputChangeDetails {
  reason: "add" | "edit" | "remove" | "clear";
  event: Event;
}

/** What a tag of your own may want to know. */
export interface TagsInputTagState {
  index: number;
  /** Why `validate` refuses it, or null. */
  error: string | null;
  disabled: boolean;
  readOnly: boolean;
}

export interface TagsInputOwnProps {
  /** The tags, when you keep them yourself. Also those that `validate` refuses. */
  value?: readonly string[] | undefined;
  /** The tags at the start, and after a reset of the form. Default none. */
  defaultValue?: readonly string[] | undefined;
  /** Runs with all the tags. `details.reason` is `"add"`, `"edit"`, `"remove"` or `"clear"`. */
  onValueChange?: ((value: string[], details: TagsInputChangeDetails) => void) | undefined;
  /** Runs with the text that isn't a tag yet, for suggestions from a server. */
  onInputValueChange?: ((text: string) => void) | undefined;
  /**
   * What ends a tag: characters, and the keys `"Enter"` and `"Tab"`. A pasted text is split at these
   * characters, at tabs and at line breaks, and with a comma among them at semicolons too. Default
   * `[",", "Enter"]`.
   */
  separators?: readonly string[] | undefined;
  /** Makes a tag of the text that is left when the focus leaves the field. Default `true`. */
  addOnBlur?: boolean | undefined;
  /** Makes tags of a pasted list at once. Default `true`. */
  addOnPaste?: boolean | undefined;
  /**
   * Says what is wrong with a tag, given the others too, and nothing when it is right. A wrong one
   * stays, marked, and the form isn't sent until it is mended or removed.
   */
  validate?: ((tag: string, others: readonly string[]) => string | null | undefined) | undefined;
  /** Tidies a text before it becomes a tag. An empty one is left out. Default: trims it. */
  normalize?: ((text: string) => string) | undefined;
  /**
   * What happens to a tag that is there already, in small or capital letters: the first one lights up,
   * nothing is seen, or it is added all the same. Default `"flash"`.
   */
  duplicates?: "flash" | "ignore" | "allow" | undefined;
  /** At most so many. Then nothing more can be typed. Default: no limit. */
  max?: number | undefined;
  /** Shows those that fit the text in a list while typing. Pass `[]` while they are still loading. */
  suggestions?: readonly string[] | undefined;
  /** Whether a tag can be changed in its place. Default `true`. */
  editable?: boolean | undefined;
  /** Shows a button that removes all tags. Default `false`. */
  showClear?: boolean | undefined;
  /** The height of one row, as Input's: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The name in the form's data, which has one entry for each tag. The name of a Field comes first. */
  name?: string | undefined;
  /** The words, for another language. */
  labels?: Partial<TagsInputLabels> | undefined;
  /** Styles the frame. */
  className?: string | undefined;
  /** Draws a tag: return a `TagsInputTag` with what you want in it. */
  children?: ((tag: string, state: TagsInputTagState) => ReactNode) | undefined;
}

export type TagsInputProps = TagsInputOwnProps &
  Omit<
    ComponentPropsWithoutRef<"input">,
    keyof TagsInputOwnProps | "type" | "onChange" | "maxLength" | "pattern"
  >;

const english: TagsInputLabels = {
  remove: (tag) => `Remove ${tag}`,
  edit: (tag) => `Edit ${tag}`,
  clear: "Remove all",
  hint: "Enter edits, Delete removes",
  added: (tags) => (tags.length === 1 ? `${tags[0]} added` : `${tags.length} tags added`),
  removed: (tag) => `${tag} removed`,
  cleared: "All tags removed",
  duplicate: (tag) => `${tag} is there already`,
  invalid: (tag, reason) => `${tag}: ${reason}`,
  full: (max) => `${max} of ${max}`,
  tooMany: (max) => `At most ${max}`,
};

interface TagContext {
  tag: string;
  index: number;
  error: string | null;
  size: FieldSize;
  /** Whether it can be changed and removed. */
  canChange: boolean;
  disabled: boolean;
  editable: boolean;
  editing: boolean;
  flashing: boolean;
  hintId: string;
  labels: TagsInputLabels;
  onEdit: () => void;
  onEdited: (text: string | null, event: Event, byKey: boolean) => void;
  onRemove: (event: Event) => void;
}

const TagContext = createContext<TagContext | null>(null);

/** The element of a tag that takes the focus: its text, or the cross of one that can't be edited. */
const STOP = "[data-tag-stop]";

/** Out of a text what belongs in tags. The last part is what is still being typed. */
function split(text: string, characters: readonly string[]): string[] {
  let parts = [text];
  for (const character of characters) parts = parts.flatMap((part) => part.split(character));
  return parts;
}

const isSame = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const isSameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((tag, i) => tag === b[i]);

const isPlainKey = ({ altKey, ctrlKey, metaKey, nativeEvent }: KeyboardEvent) =>
  !(altKey || ctrlKey || metaKey || nativeEvent.isComposing || nativeEvent.keyCode === 229);

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

export interface TagsInputTagOwnProps {
  /** Before the text, such as an avatar or an icon. It is hidden from screen readers. */
  icon?: ReactNode | undefined;
  /** `"primary"` tints one that stands out from the rest. Default `"default"`. */
  tone?: ChipTone | undefined;
  /** What is shown instead of the tag's own text. */
  children?: ReactNode | undefined;
}

export type TagsInputTagProps = TagsInputTagOwnProps & PartProps<"span">;

const iconSizes: Record<FieldSize, string> = {
  sm: "[&_svg:not([class*='size-'])]:size-3",
  md: "[&_svg:not([class*='size-'])]:size-3.5",
  lg: "[&_svg:not([class*='size-'])]:size-4",
};

/** One tag of a TagsInput. Only for the function that you pass as its children. */
export const TagsInputTag = forwardRef<HTMLSpanElement, TagsInputTagProps>(function TagsInputTag(
  { icon, tone = "default", children, ...props },
  ref,
) {
  const context = useContext(TagContext);
  if (!context) throw new Error("Glowyx UI: TagsInputTag must stand inside a TagsInput.");
  const { tag, error, size, canChange, disabled, editable, editing, labels, hintId } = context;
  const errorId = useId();
  const { ref: textRef, cut } = useIsCut({ axis: "inline" });
  /** Whether the tag had the focus before a press, so that this one asks for more. */
  const wasMarked = useRef(false);
  const settled = useRef(false);

  const canEdit = canChange && editable;
  const text = children ?? tag;
  const title = error ? labels.invalid(tag, error) : cut ? tag : undefined;
  const describedBy = [error && errorId, canEdit && hintId].filter(Boolean).join(" ") || undefined;
  const wrong = error !== null || undefined;

  let label: ReactNode;
  if (editing) {
    label = (
      <input
        data-slot="tags-input-edit"
        aria-label={labels.edit(tag)}
        defaultValue={tag}
        size={Math.max(4, tag.length)}
        autoComplete="off"
        spellCheck={false}
        // Its Field says what the tags are. This box isn't sent and has no form.
        form=""
        ref={(node) => {
          if (!node || node.ownerDocument.activeElement === node) return;
          settled.current = false;
          node.focus();
          node.select();
        }}
        onBlur={(event) => {
          if (settled.current) return;
          settled.current = true;
          context.onEdited(event.currentTarget.value, event.nativeEvent, false);
        }}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key !== "Enter" && event.key !== "Escape") return;
          event.preventDefault();
          settled.current = true;
          const next = event.key === "Enter" ? event.currentTarget.value : null;
          context.onEdited(next, event.nativeEvent, true);
        }}
        className="field-sizing-content h-full min-w-8 max-w-full bg-transparent text-[length:inherit] text-foreground outline-none pointer-coarse:text-base"
      />
    );
  } else if (canEdit) {
    label = (
      <button
        type="button"
        ref={textRef}
        data-slot="tags-input-label"
        data-tag-stop=""
        tabIndex={-1}
        aria-invalid={wrong}
        aria-describedby={describedBy}
        className={cn(
          chipClasses.label,
          "cursor-text text-start focus-visible:outline-hidden",
          // As high as the chip, so that a finger finds it.
          "h-full",
        )}
        onPointerDown={(event) => {
          const { activeElement } = event.currentTarget.getRootNode() as Document | ShadowRoot;
          wasMarked.current = activeElement === event.currentTarget;
        }}
        onClick={(event) => {
          // Safari doesn't focus a button that is pressed.
          event.currentTarget.focus();
          // The first press of a mouse marks the tag. A key has no such first press.
          if (event.detail === 0 || wasMarked.current) context.onEdit();
        }}
      >
        {text}
      </button>
    );
  } else {
    label = (
      <span ref={textRef} data-slot="tags-input-label" className={chipClasses.label}>
        {text}
      </span>
    );
  }

  return usePart(
    "span",
    "tags-input-tag",
    cn(
      chipClasses.chip,
      chipClasses.tone[tone],
      chipClasses.size[size],
      error !== null && chipClasses.invalid,
      "transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none",
      "data-flashing:border-ring data-flashing:border-solid data-flashing:ring-(length:--glowyx-ring-width,3px) data-flashing:ring-ring/50 data-flashing:duration-0",
      // The one that Delete would take. Not only for the keyboard: a press marks it too.
      "has-[[data-tag-stop]:focus]:border-primary has-[[data-tag-stop]:focus]:border-solid has-[[data-tag-stop]:focus]:bg-primary has-[[data-tag-stop]:focus]:text-primary-foreground",
      "forced-colors:has-[[data-tag-stop]:focus]:outline-2 forced-colors:has-[[data-tag-stop]:focus]:outline-[Highlight]",
    ),
    {
      ...props,
      children: (
        <>
          {icon != null && icon !== false && (
            <span
              data-slot="tags-input-icon"
              aria-hidden="true"
              className={cn("-ms-1 flex shrink-0", iconSizes[size])}
            >
              {icon}
            </span>
          )}
          {label}
          {error !== null && (
            <span id={errorId} data-slot="tags-input-error" className="sr-only">
              {error}
            </span>
          )}
          {canChange && !editing && (
            <button
              type="button"
              data-slot="tags-input-remove"
              data-tag-stop={canEdit ? undefined : ""}
              tabIndex={-1}
              aria-label={labels.remove(tag)}
              aria-describedby={canEdit ? undefined : describedBy}
              className={cn(
                chipClasses.remove,
                "[:focus~&]:text-inherit",
                !canEdit && "focus:text-inherit focus-visible:ring-0",
              )}
              onMouseDown={(event) => {
                // With a mouse the focus stays in the text that somebody is typing.
                if (isTyping(event)) event.preventDefault();
              }}
              onClick={(event) => context.onRemove(event.nativeEvent)}
            >
              <XIcon aria-hidden="true" />
            </button>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      title,
      "data-invalid": error === null ? undefined : "",
      "data-disabled": disabled ? "" : undefined,
      "data-flashing": context.flashing ? "" : undefined,
    },
  );
});

/** Whether the focus is in the text box of the field that was pressed. */
function isTyping({ currentTarget }: MouseEvent<HTMLElement>): boolean {
  const { activeElement } = currentTarget.getRootNode() as Document | ShadowRoot;
  const frame = currentTarget.closest("[data-slot=tags-input]");
  return Boolean(
    frame?.contains(activeElement) && activeElement?.matches("[data-slot=tags-input-input]"),
  );
}

const inputHeights: Record<FieldSize, string> = {
  sm: "h-5.5 px-1.5",
  md: "h-6.5 px-1.5",
  lg: "h-7.5 px-2.5",
};

const clearSizes: Record<FieldSize, string> = {
  sm: "end-[3px] top-[min(3px,(var(--glowyx-control-sm,--spacing(8))_-_2px_-_--spacing(6))/2)] size-6 [&_svg]:size-3.5",
  md: "end-[5px] top-[min(5px,(var(--glowyx-control-md,--spacing(10))_-_2px_-_--spacing(7))/2)] size-7 [&_svg]:size-4",
  lg: "end-[5px] top-[min(5px,(var(--glowyx-control-lg,--spacing(11))_-_2px_-_--spacing(8))/2)] size-8 [&_svg]:size-4",
};

interface ValidityProps {
  frame: RefObject<HTMLElement | null>;
  message: string;
}

/**
 * Tells the input that FormValue checks why the tags can't be sent. A component inside it, so that
 * this comes before Base UI looks at a new value.
 */
function Validity({ frame, message }: ValidityProps): null {
  useIsomorphicLayoutEffect(() => {
    checkedBy(frame.current)?.setCustomValidity(message);
  });
  return null;
}

/** The input of FormValue, which stands after the frame. */
function checkedBy(frame: HTMLElement | null): HTMLInputElement | null {
  let node = frame?.nextElementSibling;
  while (node && !node.matches("input[type=text][aria-hidden]")) node = node.nextElementSibling;
  return (node as HTMLInputElement | null | undefined) ?? null;
}

/**
 * A field that turns typed or pasted words into tags. What is left in the box becomes a tag when the
 * focus leaves it and before the form is sent. `className` styles the frame; `ref` and every other
 * prop go to the text box. Where only entries of a list are right, take a Combobox with `multiple`.
 */
export const TagsInput = forwardRef<HTMLInputElement, TagsInputProps>(function TagsInput(
  {
    value: valueProp,
    defaultValue = noTags,
    onValueChange,
    onInputValueChange,
    separators = standardSeparators,
    addOnBlur = true,
    addOnPaste = true,
    validate,
    normalize = trim,
    duplicates = "flash",
    max = Number.POSITIVE_INFINITY,
    suggestions,
    editable = true,
    showClear = false,
    size = "md",
    variant,
    name,
    required = false,
    disabled = false,
    readOnly = false,
    form,
    placeholder,
    labels: ownLabels,
    className,
    children: draw = drawTag,
    id,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    onKeyDown,
    onPaste,
    onCompositionEnd,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...english, ...ownLabels };
  const inherited = useContext(FieldVariantContext);
  const direction = useDirection();
  const hintId = useId();
  const frame = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const inputRef = useMergedRefs(input, forwardedRef);
  const { key: resets, ref: frameRef } = useFormReset(frame);
  const [tags, setTags] = useResetValue(resets, valueProp, defaultValue, isSameList);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [flashing, setFlashing] = useState<readonly number[]>([]);
  const { announce, region } = useAnnounce();
  const list = useRef<BaseAutocomplete.Root.Actions | null>(null);
  const [isListOpen, setIsListOpen] = useState(false);

  const [seenResets, setSeenResets] = useState(resets);
  if (seenResets !== resets) {
    setSeenResets(resets);
    setText("");
    setEditing(null);
  }

  const characters = separators.filter((each) => each !== "Enter" && each !== "Tab");
  const canChange = !disabled && !readOnly;
  const isFull = tags.length >= max;

  const errorOf = (all: readonly string[], index: number): string | null => {
    if (index >= max) return labels.tooMany(max);
    if (!validate) return null;
    const others = all.filter((_, i) => i !== index);
    return validate(all[index] as string, others) || null;
  };
  const errors = tags.map((_, index) => errorOf(tags, index));
  const firstWrong = errors.findIndex((error) => error !== null);
  const message =
    firstWrong < 0 || !canChange
      ? ""
      : labels.invalid(tags[firstWrong] as string, errors[firstWrong] as string);

  useEffect(() => {
    if (flashing.length === 0) return;
    const timer = setTimeout(() => setFlashing([]), 700);
    return () => clearTimeout(timer);
  }, [flashing]);

  const stops = () => [...(frame.current?.querySelectorAll<HTMLElement>(STOP) ?? [])];

  /** Where the focus goes once the tags are drawn: to the tag at this place, or into the box. */
  const goTo = useRef<number | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (goTo.current === null) return;
    const target = stops()[goTo.current] ?? input.current;
    goTo.current = null;
    target?.focus();
  });

  const write = (next: string) => {
    if (next === text) return;
    setText(next);
    onInputValueChange?.(next);
  };

  /** The tags after what one event has done so far: leaving a tag that was edited may do two things. */
  const latest = useRef(tags);
  useIsomorphicLayoutEffect(() => {
    latest.current = tags;
  });
  const change = (next: string[], reason: TagsInputChangeDetails["reason"], event: Event) => {
    latest.current = next;
    setTags(next);
    onValueChange?.(next, { reason, event });
  };

  /** Puts texts among the tags, in place of `gone` tags from `at` on. */
  const put = (
    texts: readonly string[],
    event: Event,
    at: number = latest.current.length,
    gone: number = 0,
  ) => {
    const next = latest.current.slice();
    next.splice(at, gone);
    const added: string[] = [];
    const known: string[] = [];
    for (const each of texts) {
      const tag = normalize(each);
      if (!tag) continue;
      if (duplicates !== "allow" && next.some((other) => isSame(other, tag))) known.push(tag);
      else {
        next.splice(at + added.length, 0, tag);
        added.push(tag);
      }
    }
    const before = latest.current[at];
    if (!isSameList(next, latest.current)) change(next, gone > 0 ? "edit" : "add", event);
    if (duplicates === "flash" && known.length > 0) {
      setFlashing(next.flatMap((tag, i) => (known.some((each) => isSame(each, tag)) ? [i] : [])));
    }

    const said: string[] = [];
    const wrong = next.findIndex((tag, i) => added.includes(tag) && errorOf(next, i) !== null);
    if (wrong >= 0) {
      said.push(labels.invalid(next[wrong] as string, errorOf(next, wrong) as string));
    } else if (added.length > 0) said.push(labels.added(added));
    if (known.length > 0) said.push(labels.duplicate(known[0] as string));
    else if (gone > 0 && added.length === 0) said.push(labels.removed(before as string));
    if (added.length > 0 && next.length >= max) said.push(labels.full(max));
    if (said.length > 0) announce(said.join(". "));
  };

  /** Makes a tag of what is in the box. */
  const take = (event: Event) => {
    if (!canChange || isFull || !text) return;
    write("");
    list.current?.close();
    put(split(text, characters), event);
  };

  const type = (next: string, event: Event) => {
    // An input method writes into the box by itself, and Android's keyboard always has one running
    // while a word is typed.
    if ((event as InputEvent).isComposing) {
      write(next);
      return;
    }
    // From the text and not from the key: Android tells nobody which one it was.
    const parts = split(next, characters);
    const rest = parts.pop() ?? "";
    if (parts.length === 0 || isFull) {
      // The space after a comma. It would stand between Backspace and the last tag.
      write(next.trim() && next);
      return;
    }
    write(rest.trimStart());
    put(parts, event);
  };

  const remove = (index: number, event: Event) => {
    const { activeElement } = (frame.current as HTMLElement).getRootNode() as Document | ShadowRoot;
    if (activeElement !== input.current) goTo.current = index;
    announce(labels.removed(tags[index] as string));
    change(
      tags.filter((_, i) => i !== index),
      "remove",
      event,
    );
  };

  /**
   * Whether a button of the mouse is down. A press on Save takes the focus away first: if the text
   * became a tag at that moment, the field could grow by a row, Save would move away from under the
   * mouse, and nothing would be pressed.
   */
  const isPressing = useRef(false);
  const leftInPress = useRef(false);
  const takeRest = useStableCallback((event: Event) => {
    if (text && addOnBlur) flushSync(() => take(event));
  });
  useEffect(() => {
    const page = input.current?.ownerDocument;
    if (!page) return;
    const onDown = () => {
      isPressing.current = true;
    };
    // Before the click does anything: what it presses may read the tags.
    const onClick = (event: Event) => {
      isPressing.current = false;
      if (!leftInPress.current) return;
      leftInPress.current = false;
      takeRest(event);
    };
    const onUp = (event: Event) => {
      // The click comes right after this, or never, if the mouse has moved on to something else.
      setTimeout(() => {
        if (isPressing.current) onClick(event);
      }, 0);
    };
    page.addEventListener("mousedown", onDown, true);
    page.addEventListener("mouseup", onUp, true);
    page.addEventListener("click", onClick, true);
    return () => {
      page.removeEventListener("mousedown", onDown, true);
      page.removeEventListener("mouseup", onUp, true);
      page.removeEventListener("click", onClick, true);
    };
  }, [takeRest]);

  // Enter in another way than ours, or a script: what was typed is sent all the same.
  const beforeSubmit = useStableCallback((event: Event) => {
    if (event.target !== input.current?.form || !text) return;
    flushSync(() => take(event));
  });
  useEffect(() => {
    const root = input.current?.getRootNode();
    root?.addEventListener("submit", beforeSubmit, true);
    return () => root?.removeEventListener("submit", beforeSubmit, true);
  }, [beforeSubmit]);

  const onTagKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const all = stops();
    const index = all.indexOf(event.target as HTMLElement);
    if (index < 0 || !isPlainKey(event)) return;
    const { key } = event;
    const forwards = direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const backwards = direction === "rtl" ? "ArrowRight" : "ArrowLeft";
    if (key === "Delete" || key === "Backspace") {
      event.preventDefault();
      // Held down it would take them all.
      if (!event.repeat) remove(index, event.nativeEvent);
    } else if (key === forwards || key === "End") {
      event.preventDefault();
      ((key === "End" ? undefined : all[index + 1]) ?? input.current)?.focus();
    } else if (key === backwards || key === "Home") {
      event.preventDefault();
      all[key === "Home" ? 0 : Math.max(0, index - 1)]?.focus();
    } else if ([...key].length === 1 && key !== " ") {
      // The key goes on into the box.
      input.current?.focus();
    }
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    // Base UI empties the box with Escape once the list is gone. Here that key is the dialog's.
    if (event.key === "Escape" && !isListOpen) {
      (event as { preventBaseUIHandler?: () => void }).preventBaseUIHandler?.();
    }
    if (event.defaultPrevented || !canChange || !isPlainKey(event)) return;
    const { key, currentTarget } = event;
    if (key === "Enter" || key === "Tab") {
      // An empty box leaves both keys what they do elsewhere: send the form, and go on.
      if (!separators.includes(key) || event.shiftKey || !text.trim()) return;
      // One of the suggestions is marked, and Base UI takes that.
      if (currentTarget.getAttribute("aria-activedescendant")) return;
      event.preventDefault();
      take(event.nativeEvent);
      return;
    }
    const backwards = direction === "rtl" ? "ArrowRight" : "ArrowLeft";
    if ((key !== "Backspace" && key !== backwards) || event.repeat || event.shiftKey) return;
    if (currentTarget.selectionStart !== 0 || currentTarget.selectionEnd !== 0) return;
    const last = stops().at(-1);
    if (!last) return;
    event.preventDefault();
    last.focus();
  };

  const onInputPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented || !addOnPaste || !canChange || isFull) return;
    const breaks = ["\n", "\r", "\t", ...characters, ...(characters.includes(",") ? [";"] : [])];
    const pasted = event.clipboardData.getData("text");
    if (split(pasted.trim(), breaks).length < 2) return;
    event.preventDefault();
    const { selectionStart, selectionEnd } = event.currentTarget;
    const before = text.slice(0, selectionStart ?? text.length);
    const after = text.slice(selectionEnd ?? text.length);
    write("");
    list.current?.close();
    put(split(before + pasted + after, breaks), event.nativeEvent);
  };

  /** What takes the focus for the label, and for an error: the tag that is wrong. */
  const focusRef = useMemo(
    () => ({
      get current(): HTMLElement | null {
        const wrong = frame.current?.querySelector<HTMLElement>(
          `[data-slot=tags-input-tag][data-invalid] ${STOP}`,
        );
        return wrong ?? input.current;
      },
    }),
    [],
  );

  const drawField = (field: FormValueField) => {
    const labelledBy = ariaLabelledBy ?? (ariaLabel ? undefined : field["aria-labelledby"]);
    const isOut = field.disabled;
    const canTouch = !isOut && !readOnly;
    const inputProps = {
      ...props,
      ref: inputRef,
      "data-slot": "tags-input-input",
      id: id ?? field.id,
      form,
      disabled: isOut,
      // Not taken away: it holds the focus of whoever added the last one.
      readOnly: readOnly || isFull,
      placeholder: tags.length === 0 ? placeholder : undefined,
      autoComplete: props.autoComplete ?? "off",
      "aria-label": ariaLabel,
      "aria-labelledby": labelledBy,
      "aria-describedby":
        [ariaDescribedBy, field["aria-describedby"]].filter(Boolean).join(" ") || undefined,
      "aria-invalid": props["aria-invalid"] ?? field["aria-invalid"],
      "aria-required": field["aria-required"],
      onKeyDown: onInputKeyDown,
      onPaste: onInputPaste,
      onCompositionEnd: (event: React.CompositionEvent<HTMLInputElement>) => {
        onCompositionEnd?.(event);
        const { currentTarget, nativeEvent } = event;
        type(currentTarget.value, nativeEvent);
      },
      className: cn(
        "min-w-12 flex-1 border-0 bg-transparent text-foreground outline-none",
        "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
        fieldClasses.typing,
        fieldClasses.text[size],
        inputHeights[size],
        isFull && "cursor-default",
        // It holds the focus, and needs no row of its own for that.
        (readOnly || isOut || isFull) && tags.length > 0 && "min-w-0 px-0",
      ),
    };

    const occurrences = new Map<string, number>();
    const box = (
      // biome-ignore lint/a11y/noStaticElementInteractions: a press beside the box goes into it, as in an input
      <div
        ref={frameRef}
        data-slot="tags-input"
        data-size={size}
        data-readonly={readOnly ? "" : undefined}
        data-disabled={isOut ? "" : undefined}
        data-invalid={field.invalid ? "" : undefined}
        className={cn(
          "relative cursor-text",
          fieldClasses.box,
          fieldClasses.frameStates,
          fieldVariants[variant ?? inherited],
          chipClasses.row[size],
          showClear && canTouch && tags.length > 0 && "pe-9",
          isOut && "cursor-(--glowyx-cursor-disabled,not-allowed)",
          className,
        )}
        onFocus={(event) => {
          leftInPress.current = false;
          field.onFocus(event);
        }}
        onBlur={(event: FocusEvent<HTMLElement>) => {
          const { currentTarget, relatedTarget, nativeEvent } = event;
          const { activeElement } = currentTarget.getRootNode() as Document | ShadowRoot;
          const stays =
            currentTarget.contains(relatedTarget) ||
            // Another window has come before this one: whoever comes back types on.
            (relatedTarget === null && activeElement === input.current);
          // At once, since a Field may check the value now.
          if (!stays) {
            if (isPressing.current) leftInPress.current = true;
            else takeRest(nativeEvent);
          }
          field.onBlur(event);
        }}
        onMouseDown={(event) => {
          const slot = (event.target as HTMLElement).dataset.slot;
          if (slot !== "tags-input" && slot !== "tags-input-item") return;
          event.preventDefault();
          input.current?.focus();
        }}
      >
        <Validity frame={frame} message={message} />
        {tags.length > 0 && (
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for none.
            role="list"
            data-slot="tags-input-list"
            aria-label={ariaLabel}
            aria-labelledby={labelledBy}
            aria-disabled={isOut || undefined}
            className="contents"
            onKeyDown={onTagKeyDown}
          >
            {tags.map((tag, index) => {
              const count = occurrences.get(tag) ?? 0;
              occurrences.set(tag, count + 1);
              const error = errors[index] ?? null;
              return (
                <li
                  key={`${tag}\n${count}`}
                  data-slot="tags-input-item"
                  className="flex min-w-0 max-w-full"
                >
                  <TagContext.Provider
                    value={{
                      tag,
                      index,
                      error,
                      size,
                      canChange: canTouch,
                      disabled: isOut,
                      editable,
                      editing: editing === index,
                      flashing: flashing.includes(index),
                      hintId,
                      labels,
                      onEdit: () => setEditing(index),
                      onEdited: (next, event, byKey) => {
                        setEditing(null);
                        if (byKey) goTo.current = index;
                        if (next !== null && next !== tag) {
                          put(split(next, characters), event, index, 1);
                        }
                      },
                      onRemove: (event) => remove(index, event),
                    }}
                  >
                    {draw(tag, { index, error, disabled: isOut, readOnly })}
                  </TagContext.Provider>
                </li>
              );
            })}
          </ul>
        )}
        {suggestions ? (
          <BaseAutocomplete.Input {...inputProps} />
        ) : (
          <input
            {...inputProps}
            value={text}
            onChange={(event) => type(event.target.value, event.nativeEvent)}
          />
        )}
        {showClear && canTouch && tags.length > 0 && (
          <button
            type="button"
            data-slot="tags-input-clear"
            // An open list hides all but the box from a screen reader, so Tab passes it by as well.
            tabIndex={isListOpen ? -1 : undefined}
            aria-label={labels.clear}
            className={cn(
              "absolute inline-flex cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-transparent text-muted-foreground",
              "focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
              "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
              "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
              clearSizes[size],
            )}
            onClick={(event) => {
              input.current?.focus();
              announce(labels.cleared);
              change([], "clear", event.nativeEvent);
            }}
          >
            <XIcon aria-hidden="true" />
          </button>
        )}
        {canTouch && editable && (
          <span id={hintId} hidden>
            {labels.hint}
          </span>
        )}
        {region}
        {suggestions && <AutocompleteStatus className="sr-only" />}
      </div>
    );
    if (!suggestions) return box;

    return (
      // In a Field, the text in the box would be taken for the Field's value.
      <BaseField.Root render={contentsOnly}>
        <Autocomplete
          items={suggestions.filter((each) => !tags.some((tag) => isSame(tag, each)))}
          value={text}
          disabled={isOut}
          readOnly={readOnly || isFull}
          actionsRef={list}
          onOpenChange={setIsListOpen}
          form={form}
          onValueChange={(next, details) => {
            if (details.reason !== "item-press") type(next, details.event);
          }}
          onItemSelect={(item, details) => {
            write("");
            put([item], details.event);
          }}
        >
          {box}
          <AutocompleteContent anchor={frame}>
            <AutocompleteList>
              {(item: string) => (
                <AutocompleteItem key={item} value={item} highlightMatch>
                  {item}
                </AutocompleteItem>
              )}
            </AutocompleteList>
          </AutocompleteContent>
        </Autocomplete>
      </BaseField.Root>
    );
  };

  return (
    <FormValue
      value={tags}
      name={name}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      form={form}
      focusRef={focusRef}
    >
      {drawField}
    </FormValue>
  );
});

const noTags: readonly string[] = [];
const standardSeparators: readonly string[] = [",", "Enter"];
const trim = (text: string) => text.trim();
const drawTag = () => <TagsInputTag />;
