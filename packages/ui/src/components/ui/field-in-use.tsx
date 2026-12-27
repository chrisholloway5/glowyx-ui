"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type SyntheticEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import {
  controlIn,
  type FieldHold,
  focusControl,
  holdField,
  isText,
  keepFrom,
  typeInto,
} from "../../lib/field-in-use-hold.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";

export interface FieldInUsePerson {
  id: string;
  name: string;
  /** Their picture. Without one it shows their initials. */
  src?: string | undefined;
}

export type FieldInUseReason = "pause" | "blur" | "unmount" | "submit";

export interface FieldInUseLabels {
  /** Default "Ben is editing this". */
  editing: (name: string) => string;
  /** After a minute without a change. Default "Ben has it but hasn't typed for a minute". */
  silent: (name: string) => string;
  /** Said when it is free again. Default "Ben is done, you can type". */
  free: (name: string) => string;
  /** Default "Ask for it". */
  ask: string;
  /** Default "Asked". */
  asked: string;
  /** Before the text that was not taken. Default "What you typed:". */
  typed: string;
  /** Said when a text was not taken. Default "What you typed is kept below the field". */
  kept: string;
  /** Default "Put it back in". */
  putBack: string;
  /** Default "Let it go". */
  drop: string;
}

const english: FieldInUseLabels = {
  editing: (name) => `${name} is editing this`,
  silent: (name) => `${name} has it but hasn’t typed for a minute`,
  free: (name) => `${name} is done, you can type`,
  ask: "Ask for it",
  asked: "Asked",
  typed: "What you typed:",
  kept: "What you typed is kept below the field",
  putBack: "Put it back in",
  drop: "Let it go",
};

export interface FieldInUseOwnProps {
  /** Who is typing in it now, somebody else. Default `null`. */
  by?: FieldInUsePerson | null | undefined;
  /**
   * The Field with its control. As a function it is told whether the field is somebody else's: give
   * `readOnly` to a control that knows it itself, such as a Select, or `disabled` to a Slider.
   */
  children: ReactElement | ((field: { readOnly: boolean }) => ReactElement);
  /** Milliseconds without a change after which it is let go; `Infinity` for never. Default `20000`. */
  releaseAfter?: number | undefined;
  /** Called with the first change. `false`, also later, refuses it. Default: none. */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing must fit too.
  onClaim?: (() => void | boolean | Promise<boolean | void>) | undefined;
  /** Called when the field is let go again. Default: none. */
  onRelease?: ((reason: FieldInUseReason) => void) | undefined;
  /** "Ask for it". Without it there is no button. Default: none. */
  onAsk?: (() => void) | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Its words, for another language. Default: English. */
  labels?: Partial<FieldInUseLabels> | undefined;
}

export type FieldInUseProps = FieldInUseOwnProps & Omit<PartProps<"div">, keyof FieldInUseOwnProps>;

/** A minute of nothing from the other person. */
const SILENT = 60_000;

/** Longer than this a timer of the browser fires at once. */
const LONGEST = 2 ** 31 - 1;
/** So long after a press or a key a new value is what the reader did. */
const DOING = 500;

/** All that a reader can do to a field. */
const ACTS =
  "KeyDown KeyUp PointerDown PointerUp MouseDown MouseUp Click DoubleClick TouchStart Wheel Paste Cut Drop DragOver".split(
    " ",
  );

/**
 * Keeps a field for the person who types in it: somebody else's is read-only, has their name and face
 * beside it and shows their value as it comes. For oneself it says when to claim it and let it go. It
 * has no connection of its own, and it never joins two people's text.
 */
export const FieldInUse = forwardRef<HTMLDivElement, FieldInUseProps>(function FieldInUse(
  {
    by = null,
    children,
    releaseAfter = 20_000,
    onClaim,
    onRelease,
    onAsk,
    size = "md",
    labels,
    ...props
  },
  forwardedRef,
) {
  const words = { ...english, ...labels };
  const id = `${useId()}-in-use`;
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const isTold = typeof children === "function";

  const [mine, setMine] = useState<"claiming" | "mine" | null>(null);
  /** What was typed and not taken. */
  const [kept, setKept] = useState<readonly { key: number; text: string }[]>([]);
  const [asked, setAsked] = useState<string | null>(null);
  const [silent, setSilent] = useState<string | null>(null);

  const claimed = useRef(false);
  /** Without an answer nobody knows whether what was typed is taken. */
  const answered = useRef(true);
  const claim = useRef(0);
  const typed = useRef("");
  /** What stood there before the key. */
  const stood = useRef("");
  /** What stood there before the claim: the app takes the field back to it before it has said no. */
  const first = useRef("");
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  const acted = useRef(0);

  const count = useRef(0);
  /** The kept text that is being typed on. */
  const live = useRef<number | null>(null);
  const isNews = useRef(false);
  const keepText = (text: string) => {
    if (!text) return;
    live.current ??= ++count.current;
    const key = live.current;
    isNews.current = true;
    setKept((all) =>
      all.some((one) => one.key === key)
        ? all.map((one) => (one.key === key ? { key, text } : one))
        : [...all, { key, text }],
    );
  };
  const letGo = (key: number | null) => setKept((all) => all.filter((one) => one.key !== key));

  const release = useStableCallback((reason: FieldInUseReason) => {
    acted.current = 0;
    if (!claimed.current) return;
    claimed.current = false;
    setMine(null);
    onRelease?.(reason);
  });

  /** Whoever else it is, the text stays beside. */
  const lose = useStableCallback(() => {
    claimed.current = false;
    answered.current = true;
    claim.current += 1;
    acted.current = 0;
    setMine(null);
    keepText(typed.current);
  });

  const begin = () => {
    clearTimeout(pause.current);
    if (releaseAfter <= LONGEST) pause.current = setTimeout(release, releaseAfter, "pause");
    if (claimed.current) return;
    claimed.current = true;
    answered.current = false;
    claim.current += 1;
    const turn = claim.current;
    // biome-ignore lint/suspicious/noConfusingVoidType: no answer is a yes.
    const settle = (yes: boolean | void) => {
      if (turn !== claim.current) return;
      if (yes === false) {
        lose();
        return;
      }
      answered.current = true;
      if (claimed.current) setMine("mine");
      letGo(live.current);
    };
    const answer = onClaim?.();
    if (typeof answer !== "object") {
      settle(answer);
      return;
    }
    setMine("claiming");
    answer.then(settle, () => settle(false));
  };

  const type = (control: Element | null) => {
    const text = isText(control) ? control.value : "";
    // Begun anew, by the reader or by the app: what is kept of the last text stays as it is.
    if (!text || stood.current !== typed.current) live.current = null;
    if (!claimed.current) first.current = stood.current;
    typed.current = text;
    stood.current = text;
    begin();
  };

  useEffect(() => {
    const form = root.current?.closest("form");
    const submit = () => release("submit");
    form?.addEventListener("submit", submit);
    return () => {
      form?.removeEventListener("submit", submit);
      release("unmount");
    };
  }, [release]);

  const byId = by?.id ?? null;
  // Somebody else has it: what one had claimed is theirs now.
  useIsomorphicLayoutEffect(() => {
    if (claimed.current || !answered.current) lose();
    live.current = null;
  }, [byId, lose]);

  const hold = useRef<FieldHold | null>(null);
  // A step, a tick or a day has no input event: it is one's own when it follows one's own press.
  const onValue = useStableCallback(() => {
    const element = root.current;
    if (by || !(Date.now() - acted.current < DOING || element?.matches(":active"))) return;
    const control = controlIn(element);
    if (!answered.current && isText(control) && control.value === first.current) return;
    type(control);
  });
  useIsomorphicLayoutEffect(() => {
    const holding = holdField(root.current as HTMLElement, onValue);
    hold.current = holding;
    return holding.end;
  }, [onValue]);
  const describedBy = by ? id : null;
  useIsomorphicLayoutEffect(() => hold.current?.set(describedBy, isTold));

  /** Where the caret was, to stay there when their value comes. */
  const caret = useRef<readonly [number, number] | null>(null);
  const keep = () => {
    const found = controlIn(root.current);
    if (!isText(found)) return;
    stood.current = found.value;
    if (found.selectionStart !== null) {
      caret.current = [found.selectionStart, found.selectionEnd as number];
    }
  };
  const before = useRef(by);
  const [value, setValue] = useState("");
  useIsomorphicLayoutEffect(() => {
    const found = controlIn(root.current);
    const now = isText(found) ? found.value : (found?.textContent ?? "");
    if (now === value) return;
    setValue(now);
    // Their last value may come together with the field.
    const isTheirs = by || before.current;
    if (!isTheirs || !isText(found) || found !== found.ownerDocument.activeElement) return;
    const [start, end] = caret.current ?? [now.length, now.length];
    if (found.selectionStart !== null) {
      found.setSelectionRange(Math.min(start, now.length), Math.min(end, now.length));
    }
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: each change of theirs begins the minute anew
  useEffect(() => {
    if (byId === null) return;
    setSilent(null);
    const timer = setTimeout(setSilent, SILENT, byId);
    return () => clearTimeout(timer);
  }, [byId, value]);

  const { announce, region } = useAnnounce({ delay: 100 });
  const isInUse = () => {
    const element = root.current;
    const isOpen = element?.querySelector("[aria-expanded=true]");
    return isOpen || element?.contains(element.ownerDocument.activeElement);
  };
  const say = useStableCallback(() => {
    const was = before.current;
    before.current = by;
    const news = isNews.current ? [words.kept] : [];
    isNews.current = false;
    if (by?.id !== was?.id) news.unshift(by ? words.editing(by.name) : words.free(was?.name ?? ""));
    if (news.length > 0 && isInUse()) announce(news.join(". "));
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: these two are what there is to say
  useEffect(() => say(), [byId, kept, say]);
  // A new person has not been asked.
  if (asked !== null && asked !== byId) setAsked(null);

  useFocusHandover(root, `${byId} ${!onAsk} ${kept.length}`, () => focusControl(root.current));

  const act = (event: SyntheticEvent) => {
    if (!by) {
      if ((event as SyntheticEvent & { key?: string }).key !== "Tab") acted.current = Date.now();
    } else keepFrom(root.current as HTMLElement, event, isTold);
    keep();
  };
  /** Dictation, an input method and a password manager write past every lock. */
  const pastLock = (event: SyntheticEvent) => {
    const target = event.target as Element;
    if (!by || (isTold && !isText(target))) return;
    event.stopPropagation();
    // Not the search in a popup.
    if (!root.current?.contains(target)) return;
    const text = hold.current?.undo(target) ?? "";
    const last = kept.find((one) => one.key === live.current)?.text ?? "";
    if (!text.startsWith(last)) live.current = null;
    keepText(text);
  };

  const face = size === "sm" ? "xs" : "sm";
  const note = (by || kept.length > 0) && (
    <div
      data-slot="field-in-use-note"
      className={cn("flex min-w-0 flex-col gap-1.5", size === "sm" ? "text-xs" : "text-sm")}
    >
      {by && (
        <div data-slot="field-in-use-who" className="flex min-w-0 flex-wrap items-center gap-2">
          <Avatar size={face} aria-hidden="true">
            {by.src && <AvatarImage src={by.src} alt="" />}
            <AvatarFallback>{initialsOf(by.name)}</AvatarFallback>
          </Avatar>
          <span
            id={id}
            data-slot="field-in-use-status"
            className="wrap-anywhere min-w-0 flex-1 basis-40"
          >
            {silent === by.id ? words.silent(by.name) : words.editing(by.name)}
          </span>
          {onAsk && (
            <Button
              size="sm"
              variant="outline"
              disabled={asked === by.id}
              focusableWhenDisabled
              onClick={() => {
                setAsked(by.id);
                onAsk();
              }}
            >
              {asked === by.id ? words.asked : words.ask}
            </Button>
          )}
        </div>
      )}
      {kept.map(({ key, text }) => (
        <div
          key={key}
          data-slot="field-in-use-kept"
          className="flex min-w-0 flex-wrap items-center gap-2"
        >
          <span
            id={`${id}-${key}`}
            data-slot="field-in-use-typed"
            className="wrap-anywhere min-w-0 flex-auto whitespace-pre-wrap"
          >
            {words.typed} <bdi>{text}</bdi>
          </span>
          {!by && (
            <Button
              size="sm"
              variant="outline"
              aria-describedby={`${id}-${key}`}
              onClick={() => {
                const found = controlIn(root.current);
                if (!isText(found)) return;
                const last = found.value;
                live.current = null;
                // What one has typed there meanwhile is not lost for it either.
                if (last === typed.current && kept.every((one) => one.text !== last)) {
                  keepText(last);
                }
                letGo(key);
                live.current = null;
                typeInto(found, text);
              }}
            >
              {words.putBack}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            aria-describedby={`${id}-${key}`}
            onClick={() => {
              focusControl(root.current)?.focus();
              letGo(key);
            }}
          >
            {words.drop}
          </Button>
        </div>
      ))}
    </div>
  );

  return usePart(
    "div",
    "field-in-use",
    "flex min-w-0 flex-col gap-1.5",
    {
      ...props,
      children: (
        <>
          {typeof children === "function" ? children({ readOnly: by !== null }) : children}
          {note}
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      ...Object.fromEntries(ACTS.map((name) => [`on${name}Capture`, act])),
      onInputCapture: pastLock,
      onChangeCapture: pastLock,
      onInput: ({ target }: SyntheticEvent) => {
        // Not the search in a popup.
        if (root.current?.contains(target as Element)) type(target as Element);
      },
      onSelectCapture: keep,
      onBlur: () => {
        setTimeout(() => {
          if (root.current && !isInUse()) release("blur");
        });
      },
      "data-size": size,
      "data-state": by ? "theirs" : kept.length > 0 ? "refused" : (mine ?? "free"),
    },
  );
});
