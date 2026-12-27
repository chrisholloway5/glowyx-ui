"use client";

import { cn } from "cn";
import {
  createContext,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { runsScript } from "../../lib/script-address.js";
import { statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";

/** A message of your own, such as one that came from a server. */
export interface ErrorSummaryError {
  /** The words. */
  message: string;
  /** The `name` of the control it is about. The entry then has its label and a link to it. */
  name?: string | undefined;
  /** What it is about, where the page has no such control. */
  label?: string | undefined;
  /** Where its link leads, where the page has no such control. */
  href?: string | undefined;
}

/** One line of the summary. */
export interface ErrorSummaryEntry extends ErrorSummaryError {
  /** Tells it from the others. */
  id: string;
}

/** What makes an element the link of an entry. */
export interface ErrorSummaryLinkProps {
  href: string;
  onClick: (event: MouseEvent) => void;
}

/** A Field or a control on the page that an entry is about, and what its link focuses. */
interface Target {
  place: Element;
  control: HTMLElement | undefined;
}

const fieldSelector = "[data-slot=field]";

// Without the inputs that Base UI hides behind its controls.
const focusable =
  "input:not([aria-hidden=true],[type=hidden]):enabled,button:enabled,select:enabled,textarea:enabled,[tabindex='0']";
const option = "[role=radio],[role=checkbox],[role=switch],[type=radio],[type=checkbox]";

const clean = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();

/** What `field` has itself, and not another Field inside it. */
const ownOf = (field: Element, selector: string) =>
  Array.from(field.querySelectorAll<HTMLElement>(selector)).filter(
    (element) => element.closest(fieldSelector) === field,
  );

/** What to focus for `place`: its control, or in a group the option that Tab goes to, else the first. */
function controlOf(place: Element): HTMLElement | undefined {
  if (!place.matches(fieldSelector)) return place as HTMLElement;
  const marked = ownOf(place, "[aria-invalid=true]:not([aria-hidden=true])")[0];
  if (marked?.matches(focusable)) return marked;
  const inside = marked
    ? Array.from(marked.querySelectorAll<HTMLElement>(focusable))
    : ownOf(place, focusable);
  return inside.find((element) => element.tabIndex === 0) ?? inside[0];
}

/** The text of a label without its mark, its star and its colon. */
function wordsOf(label: Element | null | undefined): string {
  const copy = label?.cloneNode(true) as Element | undefined;
  for (const extra of copy?.querySelectorAll("[data-slot=field-mark],[aria-hidden=true]") ?? []) {
    extra.remove();
  }
  return clean(copy?.textContent).replace(/\s*[:*]+$/, "");
}

/**
 * What a place is called. A checkbox on its own is called nothing: its label is a whole sentence,
 * such as "I agree to the terms", and says no more than the message.
 */
function labelOf({ place, control }: Target): string {
  if (!place.matches(fieldSelector)) {
    return wordsOf((control as HTMLInputElement | undefined)?.labels?.[0]);
  }
  const label =
    ownOf(place, "[data-slot=fieldset-legend]")[0] ??
    ownOf(place, "[data-slot$=field-label]").find((each) => !each.querySelector(option));
  if (label) return wordsOf(label);
  const options = ownOf(place, option).filter(
    (each) => each.getAttribute("aria-hidden") !== "true",
  );
  if (options.length === 1) return "";
  const group = control?.closest("[role=radiogroup],[role=group]") ?? control;
  const by = group?.getAttribute("aria-labelledby");
  return (
    clean(group?.getAttribute("aria-label")) ||
    wordsOf(by ? place.ownerDocument.getElementById(by) : undefined) ||
    wordsOf(place.closest("[data-slot=fieldset]")?.querySelector("[data-slot=fieldset-legend]"))
  );
}

/** The words that stand beside a wrong Field, or the browser's where nothing does. */
function messageOf({ place, control }: Target): string {
  const said = ownOf(place, "[data-slot=field-error]").flatMap((error) => {
    const items = Array.from(error.querySelectorAll("li"));
    return (items.length > 0 ? items : [error]).map((element) => clean(element.textContent));
  });
  const words = said.filter(Boolean).join(" ");
  if (words) return words;
  const inputs = [control, ...place.querySelectorAll("input")] as (HTMLInputElement | undefined)[];
  return clean(inputs.find((input) => input?.validationMessage)?.validationMessage);
}

/** The control called `name` in a form, or the Field around it. */
function placeOf(form: HTMLFormElement | null, name: string | undefined): Element | undefined {
  const named = name && form?.elements.namedItem(name);
  const element = named && "length" in named && !("form" in named) ? named[0] : named;
  if (!element) return undefined;
  return (element as Element).closest(fieldSelector) ?? (element as Element);
}

/** Opens whatever hides `element`, from the outside in: a details, a tab, an accordion's section. */
function reveal(element: Element) {
  const closed: Element[] = [];
  for (let around = element.parentElement; around; around = around.parentElement) {
    const isClosed = around.localName === "details" && !around.hasAttribute("open");
    if (isClosed || around.hasAttribute("hidden")) closed.unshift(around);
  }
  const root = element.getRootNode() as Document | ShadowRoot;
  for (const panel of closed) {
    if (panel.localName === "details") {
      panel.setAttribute("open", "");
      continue;
    }
    // As the browser's find in page does, which Base UI answers in its own state.
    flushSync(() => void panel.dispatchEvent(new Event("beforematch")));
    if (!panel.hasAttribute("hidden")) continue;
    const opener =
      panel.getAttribute("role") === "tabpanel"
        ? root.getElementById(panel.getAttribute("aria-labelledby") ?? "")
        : Array.from(root.querySelectorAll<HTMLElement>("[aria-controls]")).find(
            (each) => each.getAttribute("aria-controls") === panel.id,
          );
    flushSync(() => opener?.click());
  }
}

/** Moves to a control, with its label in view. */
function goTo({ place, control }: Target) {
  reveal(control ?? place);
  // In the middle, where no header or footer that sticks covers it.
  const isTall = place.getBoundingClientRect().height > window.innerHeight / 2;
  place.scrollIntoView?.({ block: isTall ? "start" : "center", behavior: "instant" });
  control?.focus({ preventScroll: true });
}

/** What is kept between two submits. */
const afterSubmit = (sent: boolean) => ({
  /** Whether there was a submit at all. */
  sent,
  /** Whether nobody waits for the focus any more: it was given, or somebody goes on typing. */
  taken: false,
  /** While an answer is being taken in, with whatever it makes wrong. */
  isAnswering: false,
  /** The Fields that the submit found wrong, and those that somebody has changed. */
  wrong: new Set<Element>(),
  changed: new Set<Element>(),
});

const activeIn = (node: Element) => (node.getRootNode() as Document | ShadowRoot).activeElement;

interface Summary {
  entries: readonly ErrorSummaryEntry[];
  size: "sm" | "md";
  title: ReactNode | ((count: number) => ReactNode);
  titleId: string;
  setTitleId: (id: string) => void;
  max: number | undefined;
  moreLabel: (count: number) => ReactNode;
  renderMessage: (entry: ErrorSummaryEntry) => ReactNode;
  linkOf: (entry: ErrorSummaryEntry) => ErrorSummaryLinkProps | undefined;
}

const SummaryContext = createContext<Summary | null>(null);

function useSummary(part: string): Summary {
  const summary = useContext(SummaryContext);
  if (!summary) throw new Error(`<${part}> has to be inside an <ErrorSummary>.`);
  return summary;
}

export interface ErrorSummaryOwnProps {
  /** How it stands out: `soft` with a fill, `outline` with a border, `plain` with neither. Default `"soft"`. */
  variant?: "soft" | "outline" | "plain" | undefined;
  /** The room in it and the size of its title. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The title, or a function of how many errors there are. Default "Check this answer" or "Check these answers". */
  title?: (ReactNode | ((count: number) => ReactNode)) | undefined;
  /**
   * Messages of your own, beside those it finds in the form. One with the `name` of a control takes
   * the place of what stands there. Without `name`, or with one the form doesn't have, it comes first.
   */
  errors?: readonly ErrorSummaryError[] | undefined;
  /**
   * What gets the focus when there are errors after a submit: the `summary`, the first wrong `field`,
   * or nothing of its doing. In a `Form`, the first wrong field has the focus in any case but
   * `summary`. Default `"summary"`.
   */
  focus?: "summary" | "field" | "none" | undefined;
  /** Takes an entry away as soon as its field is right. Without it, all stay until the next submit. Default `true`. */
  live?: boolean | undefined;
  /** The most entries to show. Default: all of them. */
  max?: number | undefined;
  /** Says how many more there are than `max`. Default "And 3 more". */
  moreLabel?: ((count: number) => ReactNode) | undefined;
  /** Joins label and message. Default "Email: Enter an address". */
  renderMessage?: ((entry: ErrorSummaryEntry) => ReactNode) | undefined;
  /** The id of its form, for a summary that isn't inside it. */
  form?: string | undefined;
}

export type ErrorSummaryProps = ErrorSummaryOwnProps &
  Omit<PartProps<"div">, keyof ErrorSummaryOwnProps>;

const variants = {
  soft: "border border-destructive/40 bg-destructive/8",
  outline: "border border-destructive/60 bg-card",
  plain: "",
};

const sizes = {
  sm: "gap-2.5 p-(--glowyx-error-summary-pad,--spacing(3))",
  md: "gap-3 p-(--glowyx-error-summary-pad,--spacing(4))",
};

function joined({ label, message }: ErrorSummaryEntry): string | undefined {
  if (!label || !message) return message || label;
  // A label that is a question has its mark already.
  return /[?!.？！。]$/.test(label) ? `${label} ${message}` : `${label}: ${message}`;
}
const more = (count: number) => `And ${count} more`;
const heading = (count: number) => (count === 1 ? "Check this answer" : "Check these answers");

const StatusIcon = statusIcons.error;

/**
 * What is wrong with a form, in one place, with a link to each field. In a `Form` it finds the
 * errors of the Fields by itself after a submit. It isn't there while nothing is wrong.
 */
export const ErrorSummary = forwardRef<HTMLElement, ErrorSummaryProps>(function ErrorSummary(
  {
    variant = "soft",
    size = "md",
    title = heading,
    errors,
    focus = "summary",
    live = true,
    max,
    moreLabel = more,
    renderMessage = joined,
    form: formId,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const ref = useRef<HTMLElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current as HTMLElement);

  // Before the page is there, only your own errors are known.
  const [entries, setEntries] = useState<ErrorSummaryEntry[]>(() =>
    (errors ?? []).map((error, i) => ({ ...error, id: `${id}-given-${i}` })),
  );
  const [titleId, setTitleId] = useState(`${id}-title`);
  /** Counts how often the focus was asked for. */
  const [asked, setAsked] = useState(0);

  const targets = useRef(new Map<string, Target>());
  const latest = useRef({ errors, live, focus });
  const since = useRef(afterSubmit(false));
  /** What your own errors are about and somebody has changed since they came. */
  const dropped = useRef(new Set<Element>());
  const watcher = useRef<MutationObserver | null>(null);
  const numbers = useRef({ next: 0, of: new WeakMap<Element, number>() });

  const findForm = useCallback(() => {
    const own = ref.current;
    if (!own) return null;
    if (!formId) return own.closest("form");
    return own.ownerDocument.getElementById(formId) as HTMLFormElement | null;
  }, [formId]);

  /** Reads the form, and asks for the focus if there are errors that nobody has been told of. */
  const read = useCallback(
    (isNews: boolean) => {
      const form = findForm();
      const { sent, isAnswering, wrong, changed } = since.current;
      const { errors = [], live } = latest.current;

      const fields = Array.from(form?.querySelectorAll(fieldSelector) ?? []);
      const isWrong = (field: Element) => field.hasAttribute("data-invalid");
      if (sent) {
        // A field that becomes wrong while somebody types, there or in another one, says so itself,
        // and only there.
        for (const field of fields) {
          if (!isWrong(field) || changed.has(field) || wrong.has(field)) continue;
          (isAnswering ? changed : wrong).add(field);
        }
        if (live && !fields.some((field) => wrong.has(field) && isWrong(field))) wrong.clear();
      }

      const found = new Map<string, Target>();
      const first: ErrorSummaryEntry[] = [];
      const placed: { place: Element; entry: ErrorSummaryEntry }[] = [];
      const add = (place: Element, given?: ErrorSummaryError) => {
        const { of } = numbers.current;
        if (!of.has(place)) of.set(place, numbers.current.next++);
        const key = `${id}-${of.get(place)}`;
        // Right again: what it said stays until the next submit.
        const before = !given && !isWrong(place) ? targets.current.get(key) : undefined;
        const target = before ?? { place, control: controlOf(place) };
        const { control } = target;
        if (control && !control.id) control.id = `${key}-control`;
        const old = before && entriesRef.current.find((entry) => entry.id === key);
        found.set(key, target);
        placed.push({
          place,
          entry: old ?? {
            ...given,
            id: key,
            label: given?.label ?? (labelOf(target) || undefined),
            message: given?.message ?? messageOf(target),
            href: control ? `#${control.id}` : undefined,
          },
        });
      };

      const given = new Map<Element, ErrorSummaryError>();
      errors.forEach((error, i) => {
        const place = placeOf(form, error.name);
        if (!place) {
          first.push({ ...error, id: `${id}-given-${i}` });
          return;
        }
        // Several about one control are one entry, as they are one FieldError.
        const other = given.get(place);
        given.set(
          place,
          other ? { ...other, message: `${other.message} ${error.message}` } : error,
        );
      });
      for (const [place, error] of given) {
        if (!(live && dropped.current.has(place))) add(place, error);
      }
      for (const field of fields) {
        if (wrong.has(field) && !given.has(field) && (!live || isWrong(field))) add(field);
      }
      placed.sort((a, b) =>
        a.place.compareDocumentPosition(b.place) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );

      targets.current = found;
      const next = [...first, ...placed.map(({ entry }) => entry)];
      if (JSON.stringify(next) !== JSON.stringify(entriesRef.current)) {
        entriesRef.current = next;
        setEntries(next);
      }
      if (next.length > 0 && (isNews || (sent && !since.current.taken && wrong.size > 0))) {
        since.current.taken = true;
        setAsked((count) => count + 1);
      }
    },
    [findForm, id],
  );
  const entriesRef = useRef(entries);

  useEffect(() => {
    latest.current = { errors, live, focus };
  });

  // Your own errors: news when they say something else, or come again after another submit.
  const known = useRef<{ errors: typeof errors; words: string } | null>(null);
  useEffect(() => {
    const words = JSON.stringify(errors ?? []);
    const before = known.current;
    known.current = { errors, words };
    if (before && before.errors === errors) return;
    // A page that opens with errors keeps its focus. One that shows this after a submit was in the form.
    const active = ref.current && activeIn(ref.current);
    const { sent, taken } = since.current;
    const isNews = before
      ? words !== before.words || (sent && !taken)
      : Boolean(active && findForm()?.contains(active));
    latest.current.errors = errors;
    if (isNews) {
      dropped.current.clear();
      // A form that empties the password as the errors come hasn't been given another answer.
      watcher.current?.takeRecords();
    }
    read(isNews && Boolean(errors?.length));
  }, [errors, read, findForm]);

  useEffect(() => {
    const form = findForm();
    if (!form) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const readSoon = () => {
      clearTimeout(timer);
      // The Fields have been checked by then, and say so on the page.
      timer = setTimeout(() => read(false));
    };
    const onSubmit = () => {
      since.current = afterSubmit(true);
      readSoon();
    };
    const onReset = () => {
      since.current = afterSubmit(false);
      readSoon();
    };
    const onChange = ({ target }: Event) => {
      const control = target as Element;
      const place = control.closest(fieldSelector) ?? control;
      const now = since.current;
      now.changed.add(place);
      dropped.current.add(place);
      // From here on, the focus stays where somebody types.
      now.taken = true;
      now.isAnswering = true;
      setTimeout(() => {
        now.isAnswering = false;
      });
      if (latest.current.errors?.length) readSoon();
    };
    const observer = new MutationObserver((records) => {
      const others = records.filter(({ target }) => !ref.current?.contains(target));
      let isAnswer = false;
      for (const { attributeName, oldValue, target } of others) {
        const input = target as Element;
        // React 18 writes the value of a text field again whenever it draws it.
        if (attributeName !== "value" || input.getAttribute("value") === oldValue) continue;
        // A Select, a Slider or the buttons of a Number Field change their input without an event.
        dropped.current.add(input.closest(fieldSelector) ?? input);
        isAnswer = true;
      }
      if (since.current.sent ? others.length > 0 : isAnswer && latest.current.errors?.length) {
        read(false);
      }
    });
    watcher.current = observer;
    observer.observe(form, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeOldValue: true,
      attributeFilter: ["data-invalid", "value"],
    });
    form.addEventListener("submit", onSubmit);
    form.addEventListener("reset", onReset);
    form.addEventListener("input", onChange);
    form.addEventListener("change", onChange);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      form.removeEventListener("submit", onSubmit);
      form.removeEventListener("reset", onReset);
      form.removeEventListener("input", onChange);
      form.removeEventListener("change", onChange);
    };
  }, [findForm, read]);

  useEffect(() => {
    const own = ref.current;
    if (asked === 0 || !own) return;
    if (latest.current.focus === "none") return;
    if (latest.current.focus === "field") {
      const target = entriesRef.current.map((entry) => targets.current.get(entry.id)).find(Boolean);
      if (!target?.control || activeIn(own) === target.control) return;
      // What hides the field can't be drawn open before React is done with this effect.
      const timer = setTimeout(() => goTo(target));
      return () => clearTimeout(timer);
    }
    const take = () => {
      own.focus({ preventScroll: true });
      own.scrollIntoView?.({ block: "nearest", behavior: "instant" });
    };
    take();
    // Form focuses the first wrong field for its own part, and with a server's errors only after this.
    const form = findForm();
    const onFocus = ({ target }: FocusEvent) => {
      if (!own.contains(target as Node)) take();
    };
    const stop = () => {
      clearTimeout(timer);
      form?.removeEventListener("focusin", onFocus);
      own.ownerDocument.removeEventListener("keydown", stop, true);
      own.ownerDocument.removeEventListener("pointerdown", stop, true);
    };
    const timer = setTimeout(stop, 200);
    form?.addEventListener("focusin", onFocus);
    // From here on, the focus goes where somebody wants it.
    own.ownerDocument.addEventListener("keydown", stop, true);
    own.ownerDocument.addEventListener("pointerdown", stop, true);
    return stop;
  }, [asked, findForm]);

  const linkOf = useCallback((entry: ErrorSummaryEntry): ErrorSummaryLinkProps | undefined => {
    if (!entry.href || runsScript(entry.href)) return undefined;
    return {
      href: entry.href,
      onClick: (event) => {
        const target = targets.current.get(entry.id);
        const { button, metaKey, ctrlKey, shiftKey, altKey } = event;
        if (!target || button !== 0 || metaKey || ctrlKey || shiftKey || altKey) return;
        event.preventDefault();
        goTo(target);
      },
    };
  }, []);

  const summary = useMemo<Summary>(
    () => ({ entries, size, title, titleId, setTitleId, max, moreLabel, renderMessage, linkOf }),
    [entries, size, title, titleId, max, moreLabel, renderMessage, linkOf],
  );

  const isShown = entries.length > 0;
  const body = isShown && (
    <SummaryContext.Provider value={summary}>
      <span
        data-slot="error-summary-icon"
        aria-hidden="true"
        className={cn(statusChip, statusClasses.error)}
      >
        <StatusIcon />
      </span>
      <div
        data-slot="error-summary-content"
        className="flex min-w-0 flex-1 flex-col gap-1.5 wrap-break-word"
      >
        {children ?? (
          <>
            <ErrorSummaryTitle />
            <ErrorSummaryList />
          </>
        )}
      </div>
    </SummaryContext.Provider>
  );
  return usePart(
    "div",
    "error-summary",
    // Always in the page, because from here it finds its form.
    isShown
      ? cn(
          "flex min-w-0 scroll-my-24 items-start rounded-(--glowyx-error-summary-radius,--theme(--radius-lg)) text-foreground text-sm leading-6",
          "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          sizes[size],
          variants[variant],
          variant === "plain" ? "p-0" : "forced-colors:border-2",
        )
      : "hidden",
    { className, ...props, children: body },
    ref,
    isShown
      ? {
          role: "group",
          tabIndex: -1,
          "aria-labelledby": titleId,
          "data-variant": variant,
          "data-size": size,
        }
      : { hidden: true },
  );
});

export type ErrorSummaryTitleProps = PartProps<"div">;

/** Names the summary, with the `title` of it or with children of its own. */
export const ErrorSummaryTitle = forwardRef<HTMLElement, ErrorSummaryTitleProps>(
  function ErrorSummaryTitle({ children, ...props }, ref) {
    const { title, titleId, setTitleId, entries, size } = useSummary("ErrorSummaryTitle");
    const id = props.id ?? titleId;
    useEffect(() => setTitleId(id), [id, setTitleId]);
    return usePart(
      "div",
      "error-summary-title",
      cn("font-semibold leading-6", size === "md" && "text-base"),
      {
        ...props,
        id,
        children: children ?? (typeof title === "function" ? title(entries.length) : title),
      },
      ref,
    );
  },
);

export interface ErrorSummaryListOwnProps {
  /**
   * Draws one entry. Spread `link` on an `<a>`: it leads to the control. It is undefined for an
   * entry that leads nowhere.
   */
  children?:
    | ((entry: ErrorSummaryEntry, link: ErrorSummaryLinkProps | undefined) => ReactNode)
    | undefined;
}

export type ErrorSummaryListProps = ErrorSummaryListOwnProps & Omit<PartProps<"ul">, "children">;

/** The entries, in the order of the page. A single one is a sentence and no list. */
export const ErrorSummaryList = forwardRef<HTMLElement, ErrorSummaryListProps>(
  function ErrorSummaryList({ children, ...props }, ref) {
    const { entries, max, moreLabel, renderMessage, linkOf } = useSummary("ErrorSummaryList");
    const shown = max === undefined ? entries : entries.slice(0, Math.max(1, max));
    const rest = entries.length - shown.length;
    const draw = (entry: ErrorSummaryEntry) => {
      const link = linkOf(entry);
      if (children) return children(entry, link);
      if (!link) return renderMessage(entry);
      return (
        <a
          {...link}
          data-slot="error-summary-link"
          className="rounded-sm underline decoration-foreground/40 underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none"
        >
          {renderMessage(entry)}
        </a>
      );
    };
    const [only] = shown;
    const isOne = entries.length === 1 && only !== undefined;
    return usePart(
      (isOne ? "p" : "ul") as "ul",
      "error-summary-list",
      isOne ? "" : "flex list-disc flex-col gap-0.5 ps-5 marker:text-muted-foreground",
      {
        ...props,
        children: isOne ? (
          draw(only)
        ) : (
          <>
            {shown.map((entry) => (
              <li key={entry.id}>{draw(entry)}</li>
            ))}
            {rest > 0 && (
              <li data-slot="error-summary-more" className="-ms-5 list-none text-muted-foreground">
                {moreLabel(rest)}
              </li>
            )}
          </>
        ),
      },
      ref,
    );
  },
);
