"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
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
  putBack: "Put it back in",
  drop: "Let it go",
};

export interface FieldInUseOwnProps {
  /** Who is typing in it now, somebody else. Default `null`. */
  by?: FieldInUsePerson | null | undefined;
  /** The Field with its control. */
  children: ReactElement;
  /** Milliseconds without a key after which it is let go. Default `20000`. */
  releaseAfter?: number | undefined;
  /** Called with the first key or change. `false`, also later, refuses it. Default: none. */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing must fit too.
  onClaim?: (() => void | Promise<boolean>) | undefined;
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

const CONTROL = "[role=combobox],textarea,input:not([type=hidden]):not([aria-hidden=true]),select";

type Control = HTMLElement & { value?: string; readOnly?: boolean };

const isText = (control: Element | null): control is HTMLInputElement | HTMLTextAreaElement =>
  control instanceof HTMLTextAreaElement ||
  (control instanceof HTMLInputElement && !/checkbox|radio|file|range|color/.test(control.type));

/** What is in it, for a person who types: nothing for a control of another kind. */
const textOf = (control: Element | null) => (isText(control) ? control.value : "");

/** Sets what the reader may see of a field that is somebody else's, and takes it back. */
function lock(control: Control, describedBy: string | null) {
  const set = (name: string, value: string | null) => {
    if (control.getAttribute(name) === value) return;
    if (value === null) control.removeAttribute(name);
    else control.setAttribute(name, value);
  };
  const ids = (control.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter((id) => id && !id.endsWith("-in-use"));
  set("aria-describedby", [...ids, describedBy].filter(Boolean).join(" ") || null);
  if (describedBy !== null) {
    set("aria-readonly", "true");
    if (isText(control) && !control.readOnly) {
      control.readOnly = true;
      control.dataset.inUseLocked = "";
    }
  } else if (control.dataset.inUseLocked !== undefined) {
    delete control.dataset.inUseLocked;
    control.readOnly = false;
    set("aria-readonly", null);
  } else if (!isText(control)) {
    set("aria-readonly", null);
  }
}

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
  const control = useRef<Control | null>(null);
  const find = () => root.current?.querySelector<Control>(CONTROL) ?? null;

  const [mine, setMine] = useState<"claiming" | "mine" | null>(null);
  /** What was typed and not taken. */
  const [kept, setKept] = useState<string | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const [silent, setSilent] = useState<string | null>(null);

  const claimed = useRef(false);
  const claim = useRef(0);
  const typed = useRef("");
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);

  const release = useStableCallback((reason: FieldInUseReason) => {
    if (!claimed.current) return;
    claimed.current = false;
    setMine(null);
    onRelease?.(reason);
  });

  /** Whoever else it is, the text stays beside. */
  const lose = useStableCallback(() => {
    claimed.current = false;
    setMine(null);
    if (typed.current) setKept(typed.current);
  });

  const begin = () => {
    clearTimeout(pause.current);
    pause.current = setTimeout(release, releaseAfter, "pause");
    if (claimed.current) return;
    claimed.current = true;
    claim.current += 1;
    const turn = claim.current;
    const answer = onClaim?.();
    if (!answer) {
      setMine("mine");
      return;
    }
    setMine("claiming");
    const settle = (yes: boolean) => {
      if (turn !== claim.current) return;
      if (!yes) lose();
      else if (claimed.current) setMine("mine");
    };
    answer.then(settle, () => settle(false));
  };

  const input = () => {
    typed.current = textOf(find());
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
    if (byId !== null && claimed.current) lose();
  }, [byId, lose]);

  // The control is drawn by the Field, which may draw it again at any time.
  const describedBy = by ? id : null;
  useIsomorphicLayoutEffect(() => {
    const element = root.current as HTMLElement;
    const apply = () => {
      const found = find();
      control.current = found;
      if (found) lock(found, describedBy);
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(element, {
      subtree: true,
      childList: true,
      attributeFilter: ["aria-describedby", "readonly"],
    });
    return () => observer.disconnect();
  });

  /** Where the caret was, to stay there when their value comes. */
  const caret = useRef<readonly [number, number] | null>(null);
  const keep = () => {
    const found = find();
    if (isText(found) && found.selectionStart !== null) {
      caret.current = [found.selectionStart, found.selectionEnd as number];
    }
  };
  const [value, setValue] = useState("");
  useIsomorphicLayoutEffect(() => {
    const found = find();
    const now = isText(found) ? found.value : (found?.textContent ?? "");
    if (now === value) return;
    setValue(now);
    if (!by || !isText(found) || found !== found.ownerDocument.activeElement) return;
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
  const before = useRef(by);
  const say = useStableCallback(() => {
    const was = before.current;
    before.current = by;
    const element = root.current;
    if (!element?.contains(element.ownerDocument.activeElement)) return;
    if (by) announce(words.editing(by.name));
    else if (was) announce(words.free(was.name));
  });
  useEffect(() => {
    if (before.current?.id !== (byId ?? undefined)) say();
  }, [byId, say]);
  // A new person has not been asked.
  if (asked !== null && asked !== byId) setAsked(null);

  useFocusHandover(root, `${byId} ${kept === null}`, find);

  /** A control that takes no readOnly, such as a Select, must not be opened or changed. */
  const block = (event: SyntheticEvent) => {
    if (!by || (event.target as Element).closest?.("[data-slot=field-in-use-note]")) return false;
    if (isText(find())) return false;
    const { key, ctrlKey, metaKey } = event as unknown as KeyboardEvent;
    if (key === "Tab" || key === "Escape" || ctrlKey || metaKey) return false;
    event.preventDefault();
    event.stopPropagation();
    // A prevented press gives no focus, and the mouse events may never follow.
    if (/^(pointer|mouse)down$/.test(event.type)) find()?.focus();
    return true;
  };

  const face = size === "sm" ? "xs" : "sm";
  const note = (by || kept !== null) && (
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
          <span id={id} data-slot="field-in-use-status" className="wrap-anywhere min-w-0 flex-1">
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
      {kept !== null && (
        <div data-slot="field-in-use-kept" className="flex min-w-0 flex-wrap items-center gap-2">
          <span
            data-slot="field-in-use-typed"
            className="wrap-anywhere min-w-0 flex-1 whitespace-pre-wrap"
          >
            {words.typed} <bdi>{kept}</bdi>
          </span>
          {!by && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const found = find() as HTMLInputElement;
                const proto = Object.getPrototypeOf(found);
                Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(found, kept);
                found.focus();
                setKept(null);
                found.dispatchEvent(new Event("input", { bubbles: true }));
              }}
            >
              {words.putBack}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              find()?.focus();
              setKept(null);
            }}
          >
            {words.drop}
          </Button>
        </div>
      )}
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
          {children}
          {note}
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      onInput: input,
      onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => {
        if (block(event) || by) return;
        const found = find();
        const changes = event.key.length === 1 || /^(Backspace|Delete)$/.test(event.key);
        // A text field says so itself, with input.
        if (!isText(found) && changes && !event.ctrlKey && !event.metaKey) begin();
      },
      onKeyUpCapture: keep,
      onMouseUpCapture: (event: MouseEvent<HTMLElement>) => {
        if (!block(event)) keep();
      },
      onSelectCapture: keep,
      onMouseDownCapture: block,
      onPointerDownCapture: block,
      onPointerUpCapture: block,
      onClickCapture: (event: MouseEvent<HTMLElement>) => {
        if (block(event) || by) return;
        if ((event.target as Element).closest("[role=option]")) begin();
      },
      onBlur: () => {
        setTimeout(() => {
          const element = root.current;
          const found = control.current;
          if (!element || found?.getAttribute("aria-expanded") === "true") return;
          if (!element.contains(element.ownerDocument.activeElement)) release("blur");
        });
      },
      "data-size": size,
      "data-state": by ? "theirs" : kept !== null ? "refused" : (mine ?? "free"),
    },
  );
});
