"use client";

import type { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type UseRememberedOptions, useRemembered } from "../../hooks/use-remembered.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  CONSENT_DAYS,
  CONSENT_NAME,
  type Consent,
  type ConsentSignal,
  consentSignals,
  parseConsent,
  tellTag,
} from "../../lib/consent-record.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog.js";
import { Field, FieldDescription, FieldLabel } from "./field.js";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "./responsive-dialog.js";
import { Switch } from "./switch.js";

/** One cookie, or one service that sets some. */
export interface ConsentService {
  /** The cookie's or the company's name. */
  name: string;
  /** What it is for, in a few plain words. */
  purpose: string;
  /** How long it stays: `"13 months"`. */
  duration: string;
}

/** What people allow or refuse together. */
export interface ConsentCategory {
  /** A short name for your code, such as `"analytics"`. It is what is stored. */
  id: string;
  title: string;
  /** What it is for, in one plain sentence. */
  description: string;
  /** The page can't work without it: it is always on, and nobody is asked. Default `false`. */
  required?: boolean | undefined;
  /** What is in it, for those who want to know exactly. */
  services?: readonly ConsentService[] | undefined;
  /**
   * What it stands for in Google's consent mode. The ids `analytics`, `marketing`, `functional` and
   * `preferences` need none.
   */
  signals?: readonly ConsentSignal[] | undefined;
}

/** The words that the pieces of Cookie Consent write themselves. */
export interface CookieConsentLabels {
  /** The name of the question's region. Default `"Cookies"`. */
  region: string;
  /** Default `"Reject all"`. */
  reject: string;
  /** Default `"Accept all"`. */
  accept: string;
  /** Opens the preferences, or unfolds them. Default `"Choose cookies"`. */
  choose: string;
  /** Stores the switches. Default `"Save choices"`. */
  save: string;
  /** In place of a switch on what is required. Default `"Always on"`. */
  required: string;
  /** Unfolds the services of a category. Default `"3 services"`. */
  services: (count: number) => string;
  /** The heading of the preferences, and the words of CookiePreferencesTrigger. Default `"Cookie settings"`. */
  preferences: string;
  /** Below that heading. Default `"Choose what this site may store. You can change it at any time."` */
  preferencesDescription: string;
  /** In the preferences, when the browser asks sites to leave people alone. */
  privacySignal: string;
  /** Closes the preferences. Default `"Close"`. */
  close: string;
  /** Said aloud after a choice. Default `"Your cookie choice is saved."` */
  saved: string;
  /** In the place of what a ConsentGate holds back. Gets the category's title. */
  held: (title: string) => string;
  /** The button there. Default `"Allow and show"`. */
  show: string;
}

const defaultLabels: CookieConsentLabels = {
  region: "Cookies",
  reject: "Reject all",
  accept: "Accept all",
  choose: "Choose cookies",
  save: "Save choices",
  required: "Always on",
  services: (count) => (count === 1 ? "1 service" : `${count} services`),
  preferences: "Cookie settings",
  preferencesDescription: "Choose what this site may store. You can change it at any time.",
  privacySignal:
    "Your browser asks sites not to share your data (Global Privacy Control), so everything optional is off until you turn it on here.",
  close: "Close",
  saved: "Your cookie choice is saved.",
  held: (title) => `This comes from another site. Showing it allows “${title}”.`,
  show: "Allow and show",
};

export interface UseConsentReturn {
  /** For each category, by its id, whether it is allowed now. What is optional is `false` until somebody allows it. */
  consent: Consent;
  /** Whether nothing is left to ask. */
  decided: boolean;
  /** `false` while nobody knows: on a server that hasn't read the answer, and until the browser has. */
  known: boolean;
  /** Whether the browser sends the Global Privacy Control signal. It counts as a refusal. */
  privacySignal: boolean;
  /** Allows one category, or all of them. */
  allow: (category?: string) => void;
  /** Refuses one category, or takes all of them back. */
  deny: (category?: string) => void;
  /** Stores the answer for all categories: what is missing in it is refused. */
  save: (consent: Consent) => void;
  /** Opens CookiePreferences. */
  openPreferences: () => void;
}

interface ProviderValue extends UseConsentReturn {
  categories: readonly ConsentCategory[];
  labels: CookieConsentLabels;
  /** How often somebody has answered on this page. */
  answers: number;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Opens the preferences, and gives the focus back to `from` when they close. */
  openFrom: (from: Element | null) => void;
  opener: { current: Element | null };
  /** Says that a CookiePreferences is on the page, until what it returns is called. */
  addDialog: () => () => void;
  /** Counts the bars and cards that cover the end of the page. */
  setPanels: (change: (count: number) => number) => void;
}

const ConsentContext = createContext<ProviderValue | null>(null);

function useProvider(): ProviderValue {
  const value = useContext(ConsentContext);
  if (!value) {
    throw new Error(
      "Glowyx UI: the pieces of Cookie Consent need a CookieConsentProvider around them.",
    );
  }
  return value;
}

/** What people have allowed, and the ways to change it. Needs a CookieConsentProvider around it. */
export function useConsent(): UseConsentReturn {
  const { consent, decided, known, privacySignal, allow, deny, save, openPreferences } =
    useProvider();
  return { consent, decided, known, privacySignal, allow, deny, save, openPreferences };
}

export interface ConsentChangeDetails {
  /** The ids that are allowed now and weren't before. */
  granted: readonly string[];
  /** The ids that were allowed before: delete their cookies. What has run can't be undone. */
  withdrawn: readonly string[];
}

export interface CookieConsentProviderProps {
  /** What people can allow. A category that is added later is asked for by itself. */
  categories: readonly ConsentCategory[];
  /** Raise it when a purpose changes: everybody is asked again. */
  version?: string | number | undefined;
  /**
   * The name of the cookie, or the key in another store. `""` keeps nothing, for a preview that asks
   * each time. Default `"cookie-consent"`.
   */
  name?: string | undefined;
  /** Where the answer is kept: `"cookie"`, `"local"`, `"session"` or a store of your own. Default `"cookie"`. */
  store?: UseRememberedOptions<unknown>["store"] | undefined;
  /** After so many days people are asked again. Default `180`. */
  days?: number | undefined;
  /** What `readConsent` has found on the server, `null` included. The first HTML is then right already. */
  serverValue?: Consent | null | undefined;
  /**
   * `false` where the law lets you begin without asking: all is allowed until somebody refuses, once
   * it is known that the browser doesn't. Default `true`.
   */
  regionNeedsConsent?: boolean | undefined;
  /**
   * Whether the browser asks not to be followed. It is read in the browser. On a server pass whether
   * the request's `Sec-GPC` header is `1`.
   */
  privacySignal?: boolean | undefined;
  /** Tells Google's tags by way of `window.dataLayer`: a default at first, and an update after each answer. Default `false`. */
  consentMode?: boolean | undefined;
  /** Called after each answer, also one in another tab. Not for an answer from an earlier visit. */
  onConsentChange?: ((consent: Consent, details: ConsentChangeDetails) => void) | undefined;
  /** The words, for your language. */
  labels?: Partial<CookieConsentLabels> | undefined;
  children?: ReactNode | undefined;
}

const never = () => () => {};
const readSignal = () =>
  (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnWithoutDialog(): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    "Glowyx UI: openPreferences has nothing to open. Put a <CookiePreferences /> into the CookieConsentProvider.",
  );
}

/** Keeps the answer. Put it around the page, with a CookieConsent and a CookiePreferences in it. */
export function CookieConsentProvider({
  categories,
  version,
  name = CONSENT_NAME,
  store = "cookie",
  days = CONSENT_DAYS,
  serverValue,
  regionNeedsConsent = true,
  privacySignal: givenSignal,
  consentMode = false,
  onConsentChange,
  labels: ownLabels,
  children,
}: CookieConsentProviderProps) {
  const {
    value: stored,
    setValue,
    known: read,
  } = useRemembered<Consent | null>(name, {
    defaultValue: null,
    parse: parseConsent,
    version,
    days,
    store,
    serverValue,
  });
  const heard = useSyncExternalStore<boolean | undefined>(never, readSignal, () => undefined);
  const signal = givenSignal ?? heard;
  const privacySignal = signal === true;

  const optional = categories.filter(({ required }) => !required);
  const answeredAll = optional.every(({ id }) => stored !== null && Object.hasOwn(stored, id));
  // What is allowed without a question waits for the browser, which may object.
  const known = read && (regionNeedsConsent || answeredAll || signal !== undefined);
  const byDefault = known && !regionNeedsConsent && !privacySignal;
  // By what is in them: the list may be another one at every render.
  const answered = JSON.stringify(stored);
  const allowed = JSON.stringify(
    categories.map(({ id, required = false }) => [id, required || (stored?.[id] ?? byDefault)]),
  );
  const consent = useMemo(
    () => Object.fromEntries(JSON.parse(allowed) as [string, boolean][]) as Consent,
    [allowed],
  );
  const decided = !regionNeedsConsent || privacySignal || answeredAll;

  const [answers, setAnswers] = useState(0);
  const answer = (next: (last: Consent) => Consent) => {
    setValue((last) => next(last ?? {}));
    setAnswers((count) => count + 1);
  };
  const each = (value: (id: string) => boolean) =>
    Object.fromEntries(optional.map(({ id }) => [id, value(id)]));
  // As a handler of a press it gets the event: that is no category.
  const set = (id: unknown, value: boolean) =>
    answer((last) => (typeof id === "string" ? { ...last, [id]: value } : each(() => value)));
  const allow = useStableCallback((id?: string) => set(id, true));
  const deny = useStableCallback((id?: string) => set(id, false));
  const save = useStableCallback((next: Consent) => answer(() => each((id) => next[id] === true)));

  const [open, setOpen] = useState(false);
  const opener = useRef<Element | null>(null);
  const dialogs = useRef(0);
  const [panels, setPanels] = useState(0);
  const openFrom = useCallback((from: Element | null) => {
    // Open with nothing to see, a question in the center would be gone without an answer.
    if (dialogs.current === 0) {
      warnWithoutDialog();
      return;
    }
    opener.current = from;
    setOpen(true);
  }, []);
  const addDialog = useCallback(() => {
    dialogs.current += 1;
    return () => {
      dialogs.current -= 1;
      if (dialogs.current === 0) setOpen(false);
    };
  }, []);
  const openPreferences = useCallback(() => openFrom(document.activeElement), [openFrom]);

  const before = useRef<{ answered: string; consent: Consent } | null>(null);
  const tell = useStableCallback((last: Consent) => {
    const ids = Object.keys({ ...last, ...consent });
    onConsentChange?.(consent, {
      granted: ids.filter((id) => consent[id] && !last[id]),
      withdrawn: ids.filter((id) => last[id] && !consent[id]),
    });
  });
  useEffect(() => {
    if (!known) return;
    const last = before.current;
    before.current = { answered, consent };
    if (last && (last.answered !== answered || last.consent !== consent)) tell(last.consent);
  }, [known, answered, consent, tell]);

  const sent = useRef("");
  // Before the effects in the page, one of which may start Google's tag.
  useIsomorphicLayoutEffect(() => {
    if (!consentMode) return;
    const signals = consentSignals(categories, consent);
    const text = JSON.stringify(signals);
    if (sent.current === "") {
      tellTag("consent", "default", { ...signals, ...(!known && { wait_for_update: 500 }) });
    } else if (sent.current !== text) {
      tellTag("consent", "update", signals);
    }
    sent.current = text;
  }, [consentMode, categories, consent, known]);

  const labels = { ...defaultLabels, ...ownLabels };
  return (
    <ConsentContext.Provider
      value={{
        ...{ consent, decided, known, privacySignal, allow, deny, save, openPreferences },
        ...{ categories, labels, answers, open, setOpen, openFrom, opener, addDialog, setPanels },
      }}
    >
      {children}
      {panels > 0 && (
        // The page has to scroll on until its last line, and the focus on it, is above the question.
        <div
          aria-hidden="true"
          data-slot="cookie-consent-room"
          className="h-[var(--glowyx-inset-bottom,0px)] shrink-0 print:hidden"
        />
      )}
    </ConsentContext.Provider>
  );
}

/** The start of the page's content, for a focus whose place has gone. */
function focusStart() {
  const start = document.querySelector<HTMLElement>("main, [role=main], h1");
  if (start) focusTarget(start);
}

/** As wide as each other, and what is too long goes on in a second line. */
const choiceSizes = {
  sm: "h-auto min-h-(--glowyx-control-sm,--spacing(8)) min-w-0 whitespace-normal wrap-anywhere py-1",
  md: "h-auto min-h-(--glowyx-control-md,--spacing(10)) min-w-0 whitespace-normal wrap-anywhere py-1.5",
};

/** Accepting and refusing are one component, so that neither can look like more than the other. */
function Choice({ accept, size }: { accept: boolean; size: "sm" | "md" }) {
  const { allow, deny, labels, setOpen } = useProvider();
  return (
    <Button
      variant="outline"
      size={size}
      className={choiceSizes[size]}
      onClick={() => {
        if (accept) allow();
        else deny();
        setOpen(false);
      }}
    >
      {accept ? labels.accept : labels.reject}
    </Button>
  );
}

export interface CookieConsentActionsOwnProps {
  /** The height of both buttons, 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
}

export interface CookieConsentActionsProps extends CookieConsentActionsOwnProps, PartProps<"div"> {}

/**
 * The two answers, for a question of your own. They always look the same: refusing has to be as easy
 * as accepting. Children come after them.
 */
export const CookieConsentActions = forwardRef<HTMLElement, CookieConsentActionsProps>(
  function CookieConsentActions({ size = "md", children, ...props }, ref) {
    return usePart(
      "div",
      "cookie-consent-actions",
      "grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,6.5rem),1fr))] gap-2",
      {
        ...props,
        children: (
          <>
            <Choice accept={false} size={size} />
            <Choice accept size={size} />
            {children}
          </>
        ),
      },
      ref,
    );
  },
);

/**
 * What the switches say before it is saved. Only what was touched is kept: what is allowed elsewhere
 * in the meantime, in a ConsentGate or another tab, mustn't be taken back by an old switch.
 */
function useDraft() {
  const { consent } = useProvider();
  const [touched, setTouched] = useState<Consent>({});
  return {
    draft: { ...consent, ...touched },
    onDraftChange: (id: string, allowed: boolean) =>
      setTouched((last) => ({ ...last, [id]: allowed })),
  };
}

interface CategoriesProps {
  draft: Consent;
  onDraftChange: (id: string, allowed: boolean) => void;
}

function Services({ services }: { services: readonly ConsentService[] }) {
  const { labels } = useProvider();
  return (
    <Collapsible data-slot="cookie-consent-services" className="mt-1">
      <CollapsibleTrigger className="group -mx-1 flex min-h-6 items-center gap-1 rounded-sm px-1 font-medium text-sm hover:underline">
        {labels.services(services.length)}
        <ChevronDownIcon
          data-slot="cookie-consent-chevron"
          aria-hidden="true"
          className="size-4 text-muted-foreground transition-transform duration-150 group-data-panel-open:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul
          data-slot="cookie-consent-service-list"
          className="mt-2 flex list-none flex-col gap-3 border-border border-s ps-3"
        >
          {services.map(({ name, purpose, duration }) => (
            <li key={name} data-slot="cookie-consent-service" className="wrap-anywhere">
              <span data-slot="cookie-consent-service-name" className="block font-medium">
                {name}
              </span>
              <span data-slot="cookie-consent-service-text" className="block text-muted-foreground">
                {purpose}
              </span>
              <span data-slot="cookie-consent-service-text" className="block text-muted-foreground">
                {duration}
              </span>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** A switch for each category. Nothing is stored before somebody says so. */
function Categories({ draft, onDraftChange }: CategoriesProps) {
  const { categories, labels, privacySignal } = useProvider();
  return (
    <>
      {privacySignal && (
        <p
          data-slot="cookie-consent-signal"
          className="mb-4 rounded-md bg-muted px-3 py-2 text-sm forced-colors:border"
        >
          {labels.privacySignal}
        </p>
      )}
      <ul data-slot="cookie-consent-categories" className="m-0 flex list-none flex-col p-0">
        {categories.map(({ id, title, description, required, services }) => (
          <li
            key={id}
            data-slot="cookie-consent-category"
            className="flex flex-col border-border py-4 not-first:border-t first:pt-0 last:pb-0"
          >
            {required ? (
              <div data-slot="cookie-consent-required" className="flex flex-col gap-1.5">
                <div
                  data-slot="cookie-consent-row"
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm"
                >
                  <span
                    data-slot="cookie-consent-name"
                    className="min-w-0 wrap-anywhere font-medium"
                  >
                    {title}
                  </span>
                  <span data-slot="cookie-consent-always" className="text-muted-foreground">
                    {labels.required}
                  </span>
                </div>
                <p
                  data-slot="cookie-consent-about"
                  className="wrap-break-word text-muted-foreground text-sm"
                >
                  {description}
                </p>
              </div>
            ) : (
              <Field>
                <div
                  data-slot="cookie-consent-row"
                  className="flex items-center justify-between gap-4"
                >
                  <FieldLabel className="min-w-0 flex-1 wrap-anywhere">{title}</FieldLabel>
                  <Switch
                    checked={draft[id] === true}
                    onCheckedChange={(checked) => onDraftChange(id, checked)}
                  />
                </div>
                <FieldDescription>{description}</FieldDescription>
              </Field>
            )}
            {services && services.length > 0 && <Services services={services} />}
          </li>
        ))}
      </ul>
    </>
  );
}

export interface CookieConsentOwnProps {
  /**
   * A `"bar"` across the bottom, a card in the bottom `"corner"`, or a dialog in the `"center"`, which
   * stops people until they have answered. Default `"bar"`.
   */
  variant?: "bar" | "corner" | "center" | undefined;
  /**
   * Where the categories are: behind a button that opens CookiePreferences (`"link"`), or unfolded in
   * place (`"inline"`), for the corner and the center. Default `"link"`.
   */
  details?: "link" | "inline" | undefined;
  /** The text, the buttons and the padding. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Default `"Cookies on this site"`. */
  title?: ReactNode | undefined;
  /** What you ask, and for what. Two lines are enough. */
  description?: ReactNode | undefined;
  /** The element that scrolls, when it isn't the page, for a bar or a card inside it. */
  container?: RefObject<HTMLElement | null> | undefined;
  /** After the description, such as a link to the privacy policy. */
  children?: ReactNode | undefined;
}

export type CookieConsentProps = CookieConsentOwnProps &
  Omit<PartProps<"section">, keyof CookieConsentOwnProps>;

const textClasses = { sm: "text-[0.8125rem] leading-5", md: "text-sm" };
const titleClasses = { sm: "text-sm", md: "text-base" };

const frames = {
  bar: "inset-x-0 border-t",
  // A share of what it stands in, which may be a box and not the window.
  corner:
    "start-3 mb-3 w-[min(var(--glowyx-cookie-consent-width,24rem),calc(100%-1.5rem))] rounded-(--glowyx-cookie-consent-radius,--theme(--radius-xl)) border sm:start-4 sm:mb-4",
};
const paddings = {
  bar: { sm: "px-4 py-3 sm:px-6", md: "px-4 py-4 sm:px-6 sm:py-5" },
  corner: { sm: "p-4", md: "p-5" },
};

/** The buttons, and the categories when they unfold in place. */
function Answers({
  size,
  inline,
  className,
}: {
  size: "sm" | "md";
  inline: boolean;
  className?: string | undefined;
}) {
  const { labels, openFrom, save } = useProvider();
  const [unfolded, setUnfolded] = useState(false);
  const { draft, onDraftChange } = useDraft();
  const box = useRef<HTMLDivElement>(null);
  // They stand before the button that unfolds them, where nobody would look for them with Tab.
  useEffect(() => {
    if (unfolded && box.current) focusTarget(box.current);
  }, [unfolded]);
  const choose = (
    <Button
      variant="link"
      size={size}
      className={cn(choiceSizes[size], "px-2")}
      aria-expanded={inline ? unfolded : undefined}
      aria-haspopup={inline ? undefined : "dialog"}
      onClick={({ currentTarget }) => (inline ? setUnfolded(!unfolded) : openFrom(currentTarget))}
    >
      {labels.choose}
    </Button>
  );
  return (
    <div
      data-slot="cookie-consent-answers"
      className={cn("flex min-w-0 flex-col gap-2", className)}
    >
      {inline && unfolded && (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset takes its name from a legend, and brings a border and a least width.
        <div
          ref={box}
          role="group"
          aria-label={labels.preferences}
          data-slot="cookie-consent-inline"
          className="flex flex-col gap-4 pb-2"
        >
          <Categories {...{ draft, onDraftChange }} />
          <Button
            variant="secondary"
            size={size}
            className={choiceSizes[size]}
            onClick={() => save(draft)}
          >
            {labels.save}
          </Button>
        </div>
      )}
      <CookieConsentActions size={size} />
      {choose}
    </div>
  );
}

const Panel = forwardRef<HTMLElement, CookieConsentProps & { variant: "bar" | "corner" }>(
  function Panel(
    { variant, details, size = "md", title, description, container, children, ...props },
    ref: ForwardedRef<HTMLElement>,
  ) {
    const { labels, setPanels } = useProvider();
    useIsomorphicLayoutEffect(() => {
      setPanels((count) => count + 1);
      return () => setPanels((count) => count - 1);
    }, [setPanels]);
    // After the page's own bars, or it would push a navigation away from the edge.
    const inset = useEdgeInset("bottom", { order: 100, container });
    const panel = useRef<HTMLElement>(null);
    // Its buttons go with it, and somebody with a keyboard would be nowhere.
    useIsomorphicLayoutEffect(() => {
      const element = panel.current;
      return () => {
        if (element?.contains(document.activeElement)) queueMicrotask(focusStart);
      };
    }, []);
    const bar = variant === "bar";
    return usePart(
      "section",
      "cookie-consent",
      cn(
        "fixed bottom-[var(--glowyx-inset-before,0px)] z-40 max-h-[calc(100dvh-3rem-var(--glowyx-inset-before,0px))] overflow-y-auto border-border bg-popover text-popover-foreground print:hidden",
        popupClasses.shadow,
        "transition-[opacity,translate] duration-200 ease-out starting:translate-x-0 starting:translate-y-4 starting:opacity-0 motion-reduce:transition-none",
        frames[variant],
        textClasses[size],
        // At the very edge it covers the strip that a phone keeps for itself.
        bar && "pb-[max(0px,calc(env(safe-area-inset-bottom,0px)-var(--glowyx-inset-before,0px)))]",
      ),
      {
        "aria-label": labels.region,
        ...props,
        children: (
          <div
            data-slot="cookie-consent-inner"
            className={cn("@container mx-auto flex max-w-6xl flex-col", paddings[variant][size])}
          >
            <div
              data-slot="cookie-consent-layout"
              className={cn(
                "flex min-w-0 flex-col gap-4",
                bar && "@3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:gap-10",
              )}
            >
              <div
                data-slot="cookie-consent-text"
                className={cn("flex min-w-0 flex-col gap-1", bar && "@3xl:max-w-prose")}
              >
                <p
                  data-slot="cookie-consent-title"
                  className={cn("wrap-break-word font-medium", titleClasses[size])}
                >
                  {title}
                </p>
                <div
                  data-slot="cookie-consent-description"
                  className="wrap-break-word text-muted-foreground"
                >
                  {description}
                  {children != null && <> {children}</>}
                </div>
              </div>
              <Answers
                size={size}
                inline={details === "inline" && !bar}
                className={cn(bar && "@3xl:w-80 @3xl:shrink-0")}
              />
            </div>
          </div>
        ),
      },
      useMergedRefs<HTMLElement>(inset, panel, ref),
    );
  },
);

/**
 * The first question, for as long as it has no answer. Put it before your page in the provider, so
 * that people who listen or use a keyboard come to it first. Only a choice closes it: browsing on
 * isn't consent.
 */
export const CookieConsent = forwardRef<HTMLElement, CookieConsentProps>(function CookieConsent(
  {
    variant = "bar",
    details = "link",
    size = "md",
    title = "Cookies on this site",
    description = "We need some to make this site work. With your consent we use others, which you can turn off again at any time.",
    container,
    children,
    ...props
  },
  ref,
) {
  const { known, decided, open, answers, labels } = useProvider();
  const { announce, region } = useAnnounce();
  const said = useRef(answers);
  useEffect(() => {
    if (said.current === answers) return;
    said.current = answers;
    announce(labels.saved);
  }, [answers, announce, labels.saved]);

  const asks = known && !decided;
  const box = useRef<HTMLDivElement>(null);
  const boxRef = useMergedRefs<HTMLDivElement>(box, ref as ForwardedRef<HTMLDivElement>);
  return (
    <>
      <span data-slot="cookie-consent-said" className="relative">
        {region}
      </span>
      {variant === "center" ? (
        // Two windows at once would argue about the focus: the preferences take its place.
        <Dialog open={asks && !open} disablePointerDismissal>
          <DialogContent
            size="sm"
            data-slot="cookie-consent"
            showCloseButton={false}
            initialFocus={box}
            finalFocus={() => {
              if (!open) focusStart();
              return false;
            }}
            {...(props as object)}
            ref={boxRef}
          >
            <DialogHeader className="pe-0">
              <DialogTitle className={titleClasses[size]}>{title}</DialogTitle>
              <DialogDescription render={<div />} className={textClasses[size]}>
                {description}
                {children != null && <> {children}</>}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="sm:flex-col">
              <Answers size={size} inline={details === "inline"} />
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : (
        asks && (
          <Panel
            ref={ref}
            {...{ variant, details, size, title, description, container }}
            {...props}
          >
            {children}
          </Panel>
        )
      )}
    </>
  );
});

/**
 * Three buttons below each other are higher than most footers. With large text on a phone they would
 * leave a slit for the switches, so all of the window scrolls sooner than in other dialogs.
 */
const lowRoom = {
  window: "[@container_overlay-room_(max-height:24rem)]:overflow-y-auto",
  body: "[@container_overlay-room_(max-height:24rem)]:flex-none [@container_overlay-room_(max-height:24rem)]:overflow-visible",
};

function PreferencesForm() {
  const { labels, save, setOpen } = useProvider();
  const { draft, onDraftChange } = useDraft();
  return (
    <form
      data-slot="cookie-preferences-form"
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        save(draft);
        setOpen(false);
      }}
    >
      <ResponsiveDialogBody className={lowRoom.body}>
        <Categories {...{ draft, onDraftChange }} />
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <CookieConsentActions className="sm:grid-cols-2 [&>button]:min-h-11 sm:[&>button]:min-h-10" />
        <Button type="submit" className={choiceSizes.md}>
          {labels.save}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  );
}

export interface CookiePreferencesProps extends Pick<BaseDialog.Portal.Props, "container"> {
  /** Default `"Cookie settings"`, from the provider's `labels`. */
  title?: ReactNode | undefined;
  /** A line below the title. */
  description?: ReactNode | undefined;
}

/**
 * The window with a switch for each category, a sheet on phones. Put it once into the provider. It
 * opens by CookiePreferencesTrigger, by the question and by `openPreferences`.
 */
export function CookiePreferences({ title, description, container }: CookiePreferencesProps) {
  const { open, setOpen, opener, addDialog, labels } = useProvider();
  useIsomorphicLayoutEffect(() => addDialog(), [addDialog]);
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogContent
        scroll="body"
        className={lowRoom.window}
        closeLabel={labels.close}
        container={container}
        finalFocus={() => {
          const from = opener.current;
          if (from instanceof HTMLElement && from.isConnected && from !== document.body)
            return from;
          // It was opened from the question, which has its answer and is gone.
          focusStart();
          return false;
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title ?? labels.preferences}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {description ?? labels.preferencesDescription}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <PreferencesForm />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

export type CookiePreferencesTriggerProps = PartProps<"button">;

/**
 * Opens the preferences again. Put it into the footer of every page: taking an answer back has to be
 * as easy as giving it. It looks like a link in the text around it.
 */
export const CookiePreferencesTrigger = forwardRef<HTMLElement, CookiePreferencesTriggerProps>(
  function CookiePreferencesTrigger({ children, onClick, ...props }, ref) {
    const { labels, openFrom } = useProvider();
    return usePart(
      "button",
      "cookie-preferences-trigger",
      "min-h-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm text-start underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      {
        type: "button",
        "aria-haspopup": "dialog",
        ...props,
        onClick: (event: MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          // Not what has the focus: Safari gives a button none when it is pressed.
          if (!event.defaultPrevented) openFrom(event.currentTarget);
        },
        children: children ?? labels.preferences,
      },
      ref,
    );
  },
);

export interface ConsentGateOwnProps {
  /** The id of the category that has to be allowed. */
  category: string;
  /** Rendered only once it is allowed: a script, a map, a video. */
  children?: ReactNode | undefined;
  /**
   * What stands there before. Default: a box that says why, with a button that allows the category.
   * `null` for what can't be seen, such as a script.
   */
  fallback?: ReactNode | undefined;
  /** The words of the default box's button, such as `"Show the video"`. */
  actionLabel?: string | undefined;
}

export type ConsentGateProps = ConsentGateOwnProps &
  Omit<PartProps<"div">, keyof ConsentGateOwnProps>;

/** Holds back what sets cookies until its category is allowed. */
export const ConsentGate = forwardRef<HTMLElement, ConsentGateProps>(function ConsentGate(
  { category, children, fallback, actionLabel, ...props },
  ref,
) {
  const { categories, consent, known, allow, labels } = useProvider();
  const allowed = known && consent[category] === true;
  const gate = useRef<HTMLElement>(null);
  const pressed = useRef(false);
  useEffect(() => {
    if (!allowed || !pressed.current) return;
    pressed.current = false;
    // The button had the focus. What came in its place is where people want to be.
    if (gate.current) focusTarget(gate.current);
  }, [allowed]);

  const title = categories.find(({ id }) => id === category)?.title ?? category;
  const box = (
    <div
      data-slot="consent-gate-box"
      className="flex h-full min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-border bg-muted p-5 text-center text-sm"
    >
      <p data-slot="consent-gate-text" className="max-w-prose text-balance wrap-break-word">
        {labels.held(title)}
      </p>
      <Button
        variant="outline"
        className={choiceSizes.md}
        onClick={() => {
          pressed.current = true;
          allow(category);
        }}
      >
        {actionLabel ?? labels.show}
      </Button>
    </div>
  );
  const element = usePart(
    "div",
    "consent-gate",
    // Until the answer is read it takes its room, but says nothing that may be wrong.
    known ? "min-w-0" : "invisible min-w-0",
    { ...props, children: allowed ? children : fallback === undefined ? box : fallback },
    useMergedRefs<HTMLElement>(gate, ref),
    { "data-allowed": allowed ? "" : undefined },
  );
  if (fallback === null) return allowed ? children : null;
  return element;
});
