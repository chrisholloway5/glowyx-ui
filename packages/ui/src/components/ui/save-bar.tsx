"use client";

import { cn } from "cn";
import { CheckIcon, CircleAlertIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type FocusEvent,
  forwardRef,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type LeaveRouter, useLeaveGuard } from "../../hooks/use-leave-guard.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { coverEdge } from "../../lib/cover-edge.js";
import {
  changedIn,
  type FormSnapshot,
  invalidFields,
  restoreFormSnapshot,
  takeFormSnapshot,
} from "../../lib/form-changes.js";
import { letterOf } from "../../lib/key-letter.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { isFocusable, tabbableIn } from "../../lib/tabbable.js";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog.js";
import { Button } from "./button.js";

/** The words of a SaveBar. */
export interface SaveBarLabels {
  /** How much has changed. Without a number it isn't known. Default `"3 unsaved changes"`, `"Unsaved changes"`. */
  changes: (count: number | undefined) => string;
  /** The button that saves. Default `"Save"`. */
  save: string;
  /** The button that takes the changes back. Default `"Discard"`. */
  discard: string;
  /** Stands there for a moment after that worked. Default `"Saved"`. */
  saved: string;
  /** Said when saving fails without a message. Default `"Your changes weren’t saved. Try again."`. */
  failed: string;
  /** Said when fields are wrong. Default `"2 fields need a look"`. */
  invalid: (count: number) => string;
  /** The button that goes to the first of them. Default `"Show"`. */
  show: string;
  /** Asks before many changes are taken back. Default `"Discard your changes?"`. */
  discardTitle: string;
  /** What happens then. Default `"Everything goes back to how it was last saved."`. */
  discardText: string;
  /** Asks before somebody leaves the page. Default `"Save before you leave?"`. */
  leaveTitle: string;
  /** What happens otherwise. Default `"Your changes on this page are lost if you don’t."`. */
  leaveText: string;
  /** The button of both questions that changes nothing. Default `"Keep editing"`. */
  keep: string;
}

const words: SaveBarLabels = {
  changes: (count) =>
    count === undefined
      ? "Unsaved changes"
      : `${count} unsaved ${count === 1 ? "change" : "changes"}`,
  save: "Save",
  discard: "Discard",
  saved: "Saved",
  failed: "Your changes weren’t saved. Try again.",
  invalid: (count) => (count === 1 ? "1 field needs a look" : `${count} fields need a look`),
  show: "Show",
  discardTitle: "Discard your changes?",
  discardText: "Everything goes back to how it was last saved.",
  leaveTitle: "Save before you leave?",
  leaveText: "Your changes on this page are lost if you don’t.",
  keep: "Keep editing",
};

export interface SaveBarOwnProps {
  /**
   * Saves. It gets what the form sends, once its fields are right, and the browser doesn't send it
   * then. With a promise the button loads until that settles; if it rejects, the bar says the error's
   * message. Leave it out when the form saves by itself, and pass `saving` and `error`.
   */
  onSave?: ((data: FormData) => unknown) | undefined;
  /** Called after the form is back at what was last saved. With `dirty`: takes the changes back. */
  onDiscard?: (() => void) | undefined;
  /** Whether there are changes, or how many, when you know better than the form. Then it isn't looked at. */
  dirty?: boolean | number | undefined;
  /** Whether it saves now, when the form does that by itself. */
  saving?: boolean | undefined;
  /** Why it wasn't saved. */
  error?: ReactNode | undefined;
  /** The ids of the forms it saves, when it stands outside of them. Default: the form around it. */
  forms?: readonly string[] | undefined;
  /**
   * The edge it keeps to. At the bottom it goes last in the form, at the top first,
   * where it lies over what comes next: leave room there. Default `"bottom"`.
   */
  side?: "bottom" | "top" | undefined;
  /**
   * How it stays in view: `sticky` within the form, `fixed` in the window, `static` not at all.
   * Default `"sticky"`.
   */
  strategy?: "sticky" | "fixed" | "static" | undefined;
  /** `floating` is a pill over the page, `edge` a strip as wide as its place. Default `"floating"`. */
  variant?: "floating" | "edge" | undefined;
  /** The height of the buttons: 28 or 32px. A finger gets 44 in both. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Whether to ask before discarding, or from how many changes on. Default `5`. */
  confirmDiscard?: boolean | number | undefined;
  /** Whether to ask before somebody leaves the page with changes. Default `true`. */
  guard?: boolean | undefined;
  /** The app's router, for `guard`. Next.js's `useRouter()` fits as it is. */
  router?: LeaveRouter | undefined;
  /** Whether Ctrl+S, or ⌘S on a Mac, saves. Default `true`. */
  shortcut?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<SaveBarLabels> | undefined;
}

export type SaveBarProps = SaveBarOwnProps &
  Omit<ComponentPropsWithoutRef<"section">, keyof SaveBarOwnProps>;

type State = "dirty" | "saving" | "error" | "invalid" | "saved";

interface Bar {
  state: State;
  count: number | undefined;
  wrong: number;
  error: ReactNode;
  say: SaveBarLabels;
  size: "sm" | "md";
  isInForm: boolean;
  /** Whether there is a way to take the changes back. */
  canDiscard: boolean;
  save: () => void;
  discard: () => void;
  show: () => void;
}

const BarContext = createContext<Bar | null>(null);

function useBar(part: string): Bar {
  const bar = useContext(BarContext);
  if (!bar) throw new Error(`Glowyx UI: ${part} must be inside a SaveBar.`);
  return bar;
}

/** A form, with what was last saved. */
interface Followed {
  saved: FormSnapshot;
  /** Whether anybody has used it since. A field that comes before that belongs to what was saved. */
  isTouched: boolean;
  /** The names that differed when it was looked at last. */
  changed: readonly string[];
}

/** A form that was sent, with what was in it then. */
interface Sent {
  event: Event;
  values: FormSnapshot;
  data: FormData;
}

/** So long "Saved" can be read, in ms. */
const STAYS = 1500;

const EVENTS = ["input", "change", "click", "keyup", "reset"];

/** What a control changes on the page when it changes what it sends. */
const MARKS = ["value", "checked", "name", "disabled", "aria-checked", "aria-invalid"];

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";

const messageOf = (error: unknown) => (error instanceof Error ? error.message : error);

const activeBeside = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement;

/** Scrolls what has the focus out from under the bar. */
function uncover(element: Element | null, bar: Element | null) {
  if (!(element instanceof HTMLElement) || !bar || bar.contains(element)) return;
  const over = bar.getBoundingClientRect();
  const at = element.getBoundingClientRect();
  // On the page's side of the bar, which stands at the top or at the bottom.
  const room = Math.max(over.top, window.innerHeight - over.bottom);
  if (at.bottom <= over.top || at.top >= over.bottom || at.height > room) return;
  const before = element.style.scrollMarginBlock;
  element.style.scrollMarginBlock = `${over.height + 32}px`;
  element.scrollIntoView?.({ block: "nearest" });
  element.style.scrollMarginBlock = before;
}

const looks = {
  floating: [
    "max-w-[min(var(--glowyx-save-bar-width,40rem),100%)] rounded-(--glowyx-save-bar-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border border-border bg-popover text-popover-foreground",
    // In two rows a pill would cut into its own corners.
    "@max-md/save-bar:w-full @max-sm/save-bar:rounded-(--glowyx-save-bar-radius,calc(var(--radius)*2))",
    popupClasses.shadow,
  ].join(" "),
  edge: "w-full border-border bg-background text-foreground",
};

const paddings = {
  floating: { sm: "p-1 ps-3.5", md: "p-1.5 ps-4.5" },
  edge: { sm: "px-4 py-1.5", md: "px-4 py-2.5" },
};

/** It comes from the edge it stands at. */
const moves = {
  bottom: "starting:translate-x-0 starting:translate-y-2 data-ending-style:translate-y-2",
  top: "starting:translate-x-0 starting:-translate-y-2 data-ending-style:-translate-y-2",
};

const insets = {
  bottom: "bottom-[calc(var(--glowyx-inset-bottom,0px)+env(safe-area-inset-bottom)+1rem)]",
  top: "top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+0.5rem)]",
};

const flushInsets = {
  bottom: "bottom-[var(--glowyx-inset-bottom,0px)]",
  top: "top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))]",
};

function placeClasses(
  strategy: "sticky" | "fixed" | "static",
  side: "bottom" | "top",
  variant: "floating" | "edge",
) {
  if (strategy === "static") return "";
  if (strategy === "fixed") {
    return cn(
      "fixed inset-x-0 z-40",
      side === "bottom"
        ? "bottom-[var(--glowyx-inset-before,0px)]"
        : "top-[var(--glowyx-inset-before,0px)]",
      variant === "floating" &&
        "p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]",
    );
  }
  return cn(
    // `data-…:`, because styles.css leaves the bare word out: it stands in too many comments.
    "data-[strategy=sticky]:sticky z-20",
    (variant === "floating" ? insets : flushInsets)[side],
    // Without a height, or the fields would move away under the pointer as it comes.
    side === "top" && "h-0 items-start",
  );
}

/**
 * Comes up while a form has changes, with Save and Discard. It compares what the form would send with
 * what was last saved, so typing a value back takes it away again. It never takes the focus.
 */
export const SaveBar = forwardRef<HTMLElement, SaveBarProps>(function SaveBar(
  {
    onSave,
    onDiscard,
    dirty: dirtyProp,
    saving: savingProp,
    error: errorProp,
    forms: ids,
    side = "bottom",
    strategy = "sticky",
    variant = "floating",
    size = "md",
    confirmDiscard = 5,
    guard = true,
    router,
    shortcut = true,
    labels,
    className,
    children,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const say = { ...words, ...labels };
  const { announce, region } = useAnnounce({ delay: 200 });
  const isByHand = dirtyProp !== undefined;

  const [found, setFound] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [failure, setFailure] = useState<ReactNode>(null);
  const [wrong, setWrong] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [forms, setForms] = useState<readonly HTMLFormElement[]>([]);
  const [asksDiscard, setAsksDiscard] = useState(false);

  const count = typeof dirtyProp === "number" ? dirtyProp : isByHand ? undefined : found;
  const isDirty = isByHand ? Boolean(dirtyProp) : found > 0;
  const isSaving = savingProp || isRunning;
  const error = errorProp || failure;

  const anchor = useRef<HTMLSpanElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const setBar = useMergedRefs(ref, bar);
  const followed = useRef(new Map<HTMLFormElement, Followed>());
  /** Forms that were asked to send, and those that did. The browser keeps one with wrong fields. */
  const asked = useRef(new Set<HTMLFormElement>());
  const sent = useRef(new Map<HTMLFormElement, Sent>());
  /** Sent by the form itself, and not known yet whether it arrived. */
  const underway = useRef<ReadonlyMap<HTMLFormElement, Sent> | null>(null);
  /** Known at once, and not after a render: two presses can come before that. */
  const isBusy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The field that was used last. */
  const cameFrom = useRef<HTMLElement | null>(null);
  const isInside = useRef(false);

  /** Compares now. Returns how many fields differ. */
  const look = useStableCallback(() => {
    if (isByHand) return isDirty ? 1 : 0;
    let sum = 0;
    for (const [form, state] of followed.current) {
      if (!state.isTouched) {
        const now = takeFormSnapshot(form);
        const late = [...now].filter(([name]) => !state.saved.has(name));
        if (late.length > 0) state.saved = new Map([...state.saved, ...late]);
      }
      state.changed = changedIn(form, state.saved, state.changed);
      sum += state.changed.length;
    }
    setFound(sum);
    if (sum === 0) setFailure(null);
    return sum;
  });

  /** After each change that fields are marked as wrong for, or no longer. */
  const lookAtWrong = useStableCallback(() => {
    if (wrong > 0) setWrong(forms.flatMap(invalidFields).length);
  });

  // The forms may be others at any render: one with a new key is a new element.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- it ends by itself: it sets only other forms
  useEffect(() => {
    const near = anchor.current;
    if (!near) return;
    const next = ids
      ? ids.flatMap((id) => {
          const form = near.ownerDocument.getElementById(id);
          return form instanceof HTMLFormElement ? form : [];
        })
      : [near.closest("form") ?? []].flat();
    if (next.length !== forms.length || next.some((form, index) => form !== forms[index])) {
      setForms(next);
    }
  });

  const settle = useStableCallback(() => {
    const all = new Set([...asked.current, ...sent.current.keys()]);
    const arrived = new Map(sent.current);
    asked.current.clear();
    sent.current.clear();
    if (isBusy.current || all.size === 0) return;
    const bad = [...all].flatMap(invalidFields).length;
    if (bad > 0 || arrived.size < all.size) {
      setFailure(null);
      setWrong(Math.max(1, bad));
      announce(say.invalid(Math.max(1, bad)));
      stay();
      return;
    }
    setWrong(0);
    if (onSave) {
      const data = new FormData();
      for (const { data: own } of arrived.values()) {
        for (const [name, value] of own) data.append(name, value);
      }
      void run(data, arrived);
    } else if (savingProp !== undefined) {
      underway.current = arrived;
    } else {
      // Sent by the browser, the page is about to go, and nobody knows yet how it went.
      accept(
        arrived,
        [...arrived.values()].every(({ event }) => event.defaultPrevented),
      );
    }
  });

  const settleSoon = useCallback(() => {
    clearTimeout(timer.current);
    // After the form's own handlers, and the render in which they mark fields as wrong.
    timer.current = setTimeout(settle, 0);
  }, [settle]);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** What was sent is now what is saved. What was typed since then is a change. */
  function accept(arrived: ReadonlyMap<HTMLFormElement, Sent>, isKnown = true) {
    for (const [form, { values }] of arrived) {
      if (followed.current.has(form)) {
        followed.current.set(form, { saved: values, isTouched: false, changed: [] });
      }
    }
    setFailure(null);
    look();
    if (!isKnown) return;
    setIsSaved(true);
    announce(say.saved);
  }

  function fail(reason: unknown) {
    const message = messageOf(reason);
    const text = typeof message === "string" && message ? message : say.failed;
    setFailure(text);
    announce(text);
    stay();
  }

  async function run(data: FormData, arrived: ReadonlyMap<HTMLFormElement, Sent>) {
    isBusy.current = true;
    setFailure(null);
    setIsSaved(false);
    try {
      const result = onSave?.(data);
      if (isPromise(result)) {
        setIsRunning(true);
        await result;
      }
      accept(arrived);
    } catch (reason) {
      fail(reason);
    } finally {
      isBusy.current = false;
      setIsRunning(false);
    }
  }

  const save = useStableCallback(() => {
    if (isBusy.current || isSaving || look() === 0) return;
    if (forms.length === 0) {
      if (onSave) void run(new FormData(), new Map());
      return;
    }
    for (const form of forms) {
      const state = followed.current.get(form);
      if (state?.changed.length === 0) continue;
      asked.current.add(form);
      form.requestSubmit();
    }
    settleSoon();
  });

  const takeBack = useStableCallback(() => {
    setAsksDiscard(false);
    setWrong(0);
    setFailure(null);
    setIsSaved(false);
    isLeaving.current = false;
    if (isByHand) {
      onDiscard?.();
      return;
    }
    for (const form of followed.current.keys()) form.reset();
    // Controls that aren't the browser's own start again after the event. What still differs then was
    // saved since the page came. Twice, since one field may bring another.
    const restore = (again: boolean) => {
      for (const [form, { saved }] of followed.current) restoreFormSnapshot(form, saved);
      setTimeout(() => {
        if (look() > 0 && again) restore(false);
      }, 0);
    };
    setTimeout(() => {
      restore(true);
      onDiscard?.();
    }, 0);
  });

  const discard = () => {
    const isMany = typeof confirmDiscard === "number" && (count ?? 0) >= confirmDiscard;
    if (confirmDiscard === true || isMany) setAsksDiscard(true);
    else takeBack();
  };

  const firstWrong = () => forms.flatMap(invalidFields)[0];
  const show = () => {
    const field = firstWrong();
    if (!field) return;
    // A group isn't focused itself, but what is in it.
    const target = isFocusable(field) ? field : tabbableIn(field)[0];
    target?.focus();
    (target ?? field).scrollIntoView?.({ block: "center" });
  };

  useEffect(() => {
    if (forms.length === 0) return;
    const states = followed.current;
    const [{ ownerDocument: page }] = forms as [HTMLFormElement];
    if (!isByHand) {
      for (const form of forms) {
        states.set(form, { saved: takeFormSnapshot(form), isTouched: false, changed: [] });
      }
    }
    let frame = 0;
    const lookSoon = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        look();
        lookAtWrong();
      });
    };
    const onEvent = ({ target, type }: Event) => {
      const own = forms.find(
        (form) => form.contains(target as Node) || (target as HTMLInputElement).form === form,
      );
      const state = own && states.get(own);
      if (state) state.isTouched = true;
      // A field that is out of use goes back as well.
      if (state && type === "reset") state.changed = [];
      lookSoon();
    };
    const onSubmit = (event: Event) => {
      const form = event.currentTarget as HTMLFormElement;
      if (event.target !== form) return;
      if (onSaveRef.current) event.preventDefault();
      sent.current.set(form, { event, values: takeFormSnapshot(form), data: new FormData(form) });
      settleSoon();
    };
    const onFocusIn = ({ target }: globalThis.FocusEvent) => {
      if (place.current?.contains(target as Node)) return;
      cameFrom.current = target as HTMLElement;
      // After the browser has scrolled to it by itself.
      requestAnimationFrame(() => uncover(target as HTMLElement, bar.current));
    };
    // On the page: the popup of a Select is not in the form, nor is a field that names it by its id.
    for (const type of EVENTS) page.addEventListener(type, onEvent, true);
    const observer = new MutationObserver(lookSoon);
    for (const form of forms) {
      form.addEventListener("submit", onSubmit, true);
      form.addEventListener("focusin", onFocusIn);
      observer.observe(form, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: MARKS,
      });
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const type of EVENTS) page.removeEventListener(type, onEvent, true);
      for (const form of forms) {
        form.removeEventListener("submit", onSubmit, true);
        form.removeEventListener("focusin", onFocusIn);
        states.delete(form);
      }
    };
  }, [forms, isByHand, look, lookAtWrong, settleSoon]);

  const onSaveRef = useRef(onSave);
  useEffect(() => {
    onSaveRef.current = onSave;
  });

  // The form saves by itself, and says so.
  const wasSaving = useRef(false);
  const onSavingEnds = useStableCallback(() => {
    // Quick as it was, the form may not have been looked at yet.
    const arrived = underway.current ?? (sent.current.size > 0 ? new Map(sent.current) : null);
    underway.current = null;
    if (errorProp) {
      announce(typeof errorProp === "string" ? errorProp : say.failed);
      stay();
    } else if (arrived || isByHand) {
      asked.current.clear();
      sent.current.clear();
      accept(arrived ?? new Map());
    }
  });
  useEffect(() => {
    if (wasSaving.current && !savingProp) onSavingEnds();
    wasSaving.current = Boolean(savingProp);
  }, [savingProp, onSavingEnds]);

  useEffect(() => {
    if (!isSaved) return;
    const wait = setTimeout(() => setIsSaved(false), STAYS);
    return () => clearTimeout(wait);
  }, [isSaved]);

  /** Somebody has chosen to leave without the changes. Some controls take a moment to go back. */
  const isLeaving = useRef(false);
  const { blocked, proceed, stay } = useLeaveGuard(guard && isDirty, { router, unload: false });
  useEffect(() => {
    if (!guard || !isDirty) return;
    // Not the guard's own: a form that the browser sends right now is no loss.
    const onUnload = (event: BeforeUnloadEvent) => {
      const isSent = [...sent.current.values()].some(
        ({ event: sending }) => !sending.defaultPrevented,
      );
      if (isLeaving.current || isSent || look() === 0) return;
      event.preventDefault();
      // For browsers from before 2024.
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [guard, isDirty, look]);

  const [inDialogs, setInDialogs] = useState(false);
  useEffect(() => {
    setInDialogs(anchor.current?.closest("[role=dialog],[role=alertdialog]") != null);
  }, []);
  // Only with changes, so that of several bars on a page the right one gets it.
  useHotkey("mod+s", save, { enabled: shortcut && isDirty, inFields: true, inDialogs });
  useEffect(() => {
    if (!shortcut) return;
    // Pressed once too often, it shouldn't save the page as a file.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.shiftKey || event.altKey || event.ctrlKey === event.metaKey) return;
      if (letterOf(event) === "s") event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcut]);

  const isShown = isDirty || isSaving || isSaved;
  const [phase, setPhase] = useState<"closed" | "open" | "closing">(isShown ? "open" : "closed");
  const now: State = isSaving
    ? "saving"
    : !isDirty
      ? "saved"
      : wrong > 0
        ? "invalid"
        : error
          ? "error"
          : "dirty";
  /** What it says while it fades: neither "Saved" after a discard nor "0 changes". */
  const [last, setLast] = useState({ state: now, count });
  if (isShown && (last.state !== now || last.count !== count)) setLast({ state: now, count });
  if (isShown && phase !== "open") setPhase("open");
  if (!isShown && phase === "open") setPhase("closing");

  useEffect(() => {
    if (phase !== "closing") return;
    let current = true;
    const moving = bar.current?.getAnimations?.() ?? [];
    Promise.allSettled(moving.map(({ finished }) => finished)).then(() => {
      if (current) setPhase("closed");
    });
    return () => {
      current = false;
    };
  }, [phase]);

  const spoken = say.changes(count);
  const isOpen = phase !== "closed";
  // biome-ignore lint/correctness/useExhaustiveDependencies: said as it comes, not at each change
  useEffect(() => {
    if (isDirty) announce(spoken);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- said as it comes, not at each change
  }, [isDirty]);

  // Its buttons go, and the focus with them would be nowhere.
  const isUsable = isDirty || isSaving;
  useIsomorphicLayoutEffect(() => {
    if (isUsable || !isInside.current || !anchor.current) return;
    isInside.current = false;
    const active = activeBeside(anchor.current);
    const field = cameFrom.current;
    // Only for the keyboard: on a phone the field would bring its own keyboard up.
    if (active?.matches(":focus-visible") && field?.isConnected && isFocusable(field)) {
      field.focus({ preventScroll: true });
      return;
    }
    const box = forms[0] ?? anchor.current.parentElement;
    if (!box) return;
    if (!box.hasAttribute("tabindex")) {
      box.tabIndex = -1;
      box.style.outline = "none";
      const clear = () => {
        box.removeAttribute("tabindex");
        box.style.outline = "";
      };
      box.addEventListener("blur", clear, { once: true });
    }
    box.focus({ preventScroll: true });
  }, [isUsable, forms]);

  // Over the keyboard of a phone, which lies on the page and makes only what is seen of it smaller.
  useEffect(() => {
    const view = window.visualViewport;
    const box = place.current;
    if (!isOpen || !box) return;
    uncover(activeBeside(box), bar.current);
    if (!view || side === "top" || strategy === "static") return;
    let shift = 0;
    const move = () => {
      const bottom = box.getBoundingClientRect().bottom + shift;
      const hidden = window.innerHeight - view.height > 100 && view.scale === 1;
      const next = hidden ? Math.max(0, Math.round(bottom - view.offsetTop - view.height) + 8) : 0;
      if (next === shift) return;
      shift = next;
      box.style.translate = next ? `0 ${-next}px` : "";
      uncover(activeBeside(box), bar.current);
    };
    move();
    view.addEventListener("resize", move);
    view.addEventListener("scroll", move);
    return () => {
      view.removeEventListener("resize", move);
      view.removeEventListener("scroll", move);
      box.style.translate = "";
    };
  }, [isOpen, side, strategy]);

  const inset = useEdgeInset(side, { active: phase === "open" && strategy === "fixed" });
  const setPlace = useMergedRefs(place, inset);
  const sticks = phase === "open" && strategy === "sticky" && side === "bottom";
  useEffect(() => {
    if (sticks && place.current) return coverEdge(place.current);
  }, [sticks]);

  const question = blocked ? "leave" : asksDiscard ? "discard" : null;
  /** Stays while the dialog fades. */
  const [asks, setAsks] = useState(question);
  if (question && question !== asks) setAsks(question);

  return (
    <BarContext.Provider
      value={{
        ...last,
        wrong,
        error,
        say,
        size,
        isInForm: !ids && forms.length > 0,
        canDiscard: !isByHand || onDiscard !== undefined,
        save,
        discard,
        show,
      }}
    >
      {isOpen && (
        <div
          ref={setPlace}
          data-slot="save-bar-place"
          data-strategy={strategy}
          className={cn(
            // Only the bar takes the pointer, not the empty strip beside it.
            "pointer-events-none flex w-full min-w-0 justify-center @container/save-bar",
            placeClasses(strategy, side, variant),
          )}
        >
          <section
            aria-label={say.changes(undefined)}
            {...props}
            ref={setBar}
            data-slot="save-bar"
            data-variant={variant}
            data-side={side}
            data-size={size}
            data-state={last.state}
            data-ending-style={phase === "closing" ? "" : undefined}
            className={cn(
              "flex min-w-0 items-center gap-x-4 gap-y-2 text-sm @max-sm/save-bar:flex-col @max-sm/save-bar:items-stretch",
              "transition-[opacity,translate] duration-150 ease-out starting:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none",
              looks[variant],
              paddings[variant][size],
              "@max-sm/save-bar:p-3 @max-sm/save-bar:pt-3.5",
              moves[side],
              variant === "edge" && (side === "bottom" ? "border-t" : "border-b"),
              variant === "edge" &&
                strategy !== "static" &&
                side === "bottom" &&
                "pb-[max(0.625rem,env(safe-area-inset-bottom))]",
              // On its way out it can't be pressed any more.
              phase === "open" && "pointer-events-auto",
              className,
            )}
            onFocus={(event: FocusEvent<HTMLElement>) => {
              isInside.current = true;
              onFocus?.(event);
            }}
            onBlur={(event: FocusEvent<HTMLElement>) => {
              // Without a next one it may be the window that lost it.
              if (event.relatedTarget) isInside.current = false;
              onBlur?.(event);
            }}
          >
            {children ?? (
              <>
                <SaveBarMessage />
                <SaveBarActions />
              </>
            )}
          </section>
        </div>
      )}
      {isOpen && strategy === "fixed" && side === "bottom" && (
        // Room for it under the last field.
        <div aria-hidden="true" data-slot="save-bar-room" className="h-20" />
      )}
      <AlertDialog
        open={question !== null}
        onOpenChange={(open) => {
          if (open) return;
          setAsksDiscard(false);
          stay();
        }}
      >
        <AlertDialogContent finalFocus={() => (wrong > 0 && firstWrong()) || true}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {asks === "leave" ? say.leaveTitle : say.discardTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {asks === "leave" ? say.leaveText : say.discardText}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>{say.keep}</AlertDialogClose>
            <Button
              variant={asks === "leave" ? "outline" : "destructive"}
              disabled={isSaving}
              onClick={() => {
                takeBack();
                if (asks !== "leave") return;
                isLeaving.current = true;
                proceed();
              }}
            >
              {say.discard}
            </Button>
            {asks === "leave" && (
              <Button loading={isSaving} onClick={save}>
                {say.save}
              </Button>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Always there, or what is said as the bar appears would be missed. Out of the flow. */}
      <span ref={anchor} data-slot="save-bar-voice" className="absolute size-0 overflow-hidden">
        {region}
      </span>
    </BarContext.Provider>
  );
});

export interface SaveBarMessageProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Writes the text from the number of changes, which isn't always known. Default: `labels.changes`. */
  children?: ((count: number | undefined) => ReactNode) | undefined;
}

const marks = {
  dirty: (
    <span
      data-slot="save-bar-dot"
      className="mx-1 size-2 rounded-full bg-warning forced-colors:bg-[CanvasText]"
    />
  ),
  wrong: <CircleAlertIcon data-slot="save-bar-icon" className="size-4 text-destructive" />,
  saved: <CheckIcon data-slot="save-bar-icon" className="size-4 text-success" />,
};

/** How it stands: how many changes there are, what is wrong with them, or that they are saved. */
export const SaveBarMessage = forwardRef<HTMLDivElement, SaveBarMessageProps>(
  function SaveBarMessage({ children, className, ...props }, ref) {
    const { state, count, wrong, error, say, show, size } = useBar("SaveBarMessage");
    const isWrong = state === "error" || state === "invalid";
    return (
      <div
        ref={ref}
        data-slot="save-bar-message"
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2 font-medium tabular-nums",
          size === "sm" && "text-[0.8125rem]",
          className,
        )}
        {...props}
      >
        <span aria-hidden="true" data-slot="save-bar-mark" className="flex shrink-0">
          {isWrong ? marks.wrong : state === "saved" ? marks.saved : marks.dirty}
        </span>
        <span data-slot="save-bar-text" className="min-w-0 wrap-anywhere">
          {state === "invalid"
            ? say.invalid(wrong)
            : state === "error"
              ? error
              : state === "saved"
                ? say.saved
                : (children ?? say.changes)(count)}
        </span>
        {state === "invalid" && (
          <Button
            variant="link"
            size="sm"
            className="h-auto px-1 pointer-coarse:py-3"
            onClick={show}
          >
            {say.show}
          </Button>
        )}
      </div>
    );
  },
);

export type SaveBarActionsProps = ComponentPropsWithoutRef<"div">;

/** Discard and Save. What you put in it goes before them. */
export const SaveBarActions = forwardRef<HTMLDivElement, SaveBarActionsProps>(
  function SaveBarActions({ children, className, ...props }, ref) {
    const { state, say, size, isInForm, canDiscard, save, discard } = useBar("SaveBarActions");
    const button = cn(
      size === "sm" && "h-7 px-3 text-xs",
      "@max-sm/save-bar:flex-1 pointer-coarse:h-11 pointer-coarse:px-5",
    );
    return (
      <div
        ref={ref}
        data-slot="save-bar-actions"
        className={cn(
          "flex shrink-0 flex-wrap items-center gap-1.5",
          // They keep their room, or the bar would jump to another width for a moment.
          state === "saved" && "invisible",
          className,
        )}
        {...props}
      >
        {children}
        {canDiscard && (
          <Button
            variant="ghost"
            size="sm"
            className={button}
            disabled={state === "saving"}
            focusableWhenDisabled
            onClick={discard}
          >
            {say.discard}
          </Button>
        )}
        <Button
          // With a button that submits, Enter in a field saves as well.
          type={isInForm ? "submit" : "button"}
          size="sm"
          className={button}
          loading={state === "saving"}
          aria-keyshortcuts="Control+S Meta+S"
          onClick={(event) => {
            event.preventDefault();
            save();
          }}
        >
          {say.save}
        </Button>
      </div>
    );
  },
);
