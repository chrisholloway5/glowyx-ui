"use client";

import { cn } from "cn";
import { LockIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { type SubmitAction, useFormSubmit } from "../../hooks/use-form-submit.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type LeaveRouter, useLeaveGuard } from "../../hooks/use-leave-guard.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { formatDate } from "../../lib/date-format.js";
import {
  changedIn,
  changedNames,
  type FormSnapshot,
  restoreFormSnapshot,
  takeFormSnapshot,
} from "../../lib/form-changes.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import {
  askingForm,
  forgetSettingsForm,
  hasSameTexts,
  type SentTexts,
  settingsForms,
  tellSettingsForm,
  textsFor,
  textsIn,
  withTexts,
} from "../../lib/settings-forms.js";
import type { SettingsLeave } from "../../lib/settings-leave.js";
import { type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button } from "./button.js";
import { Form } from "./form.js";
import { InlineMessage } from "./inline-message.js";
import type { SaveBarProps } from "./save-bar.js";

/** What a panel's parts tell it, and hear from it. */
interface Panel {
  /** For a title without an id of its own. */
  titleId: string;
  /** The id of the title that is there. */
  namedBy: string | undefined;
  setTitle: (id: string | undefined) => void;
  lockId: string;
  isLocked: boolean;
  /** Tells of a lock for as long as it is there. */
  lock: () => () => void;
}

const PanelContext = createContext<Panel | null>(null);

/** What a SettingsForm hands to its body and its footer. */
interface FormPanel {
  say: SettingsFormLabels;
  tone: "default" | "danger";
  inBar: boolean;
  changes: number;
  pending: boolean;
  message: string | null;
  told: "saved" | "nothing" | null;
  /** When it was saved last on this page. */
  savedAt: number | null;
  hasOffer: boolean;
  takeOffer: () => void;
}

const FormPanelContext = createContext<FormPanel | null>(null);

export interface SettingsPanelOwnProps {
  /** `danger` is for what can't be taken back. Say so in the title too. Default `"default"`. */
  tone?: "default" | "danger" | undefined;
  /**
   * `card` is a surface of its own. `aside` has none and puts the header beside the rest where the
   * panel is 48rem wide. `plain` is only the parts, one below the other. Default `"card"`.
   */
  layout?: "card" | "aside" | "plain" | undefined;
}

export type SettingsPanelProps = SettingsPanelOwnProps & PartProps<"section">;

const frames = {
  card: {
    default: "border-border",
    danger: "border-destructive/60",
    both: "rounded-xl border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
  },
  // A line between two panels, and over a dangerous one in any case.
  aside: {
    default:
      "[[data-slot=settings-panel]+&]:border-border [[data-slot=settings-panel]+&]:border-t [[data-slot=settings-panel]+&]:pt-8",
    danger: "border-destructive/60 border-t pt-8",
    both: "",
  },
  plain: { default: "", danger: "border-destructive/60 border-s-2 ps-5", both: "" },
};

const inners = {
  card: "gap-5 py-6 has-[>[data-slot=settings-panel-footer]]:pb-0",
  aside: cn(
    "gap-5 @min-[48rem]/settings-panel:grid @min-[48rem]/settings-panel:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @min-[48rem]/settings-panel:grid-rows-[auto_auto_auto_1fr] @min-[48rem]/settings-panel:gap-x-10 @min-[48rem]/settings-panel:gap-y-0",
    // The header stands beside all of the others. So the space between these is theirs, or a long
    // description would push them apart.
    "@min-[48rem]/settings-panel:[&>[data-slot=settings-panel-header]]:row-span-4 @min-[48rem]/settings-panel:[&>[data-slot=settings-panel-header]]:row-start-1",
    "@min-[48rem]/settings-panel:[&>:not([data-slot=settings-panel-header])]:col-start-2",
    "@min-[48rem]/settings-panel:[&>:is(:nth-child(n+2_of_:not([data-slot=settings-panel-header],.sr-only)),:not([data-slot=settings-panel-header],.sr-only)~:where(.sr-only:not([data-slot=settings-panel-header])))]:mt-5",
  ),
  plain: "gap-5",
};

const innerClasses = (layout: keyof typeof inners) =>
  cn("relative flex min-w-0 flex-col", inners[layout]);

/** Whether a lock with a reason is among them. So the first paint, and a server's, is locked already. */
function hasLock(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => {
    if (!isValidElement<{ reason?: ReactNode; children?: ReactNode }>(child)) return false;
    if (child.type === Fragment) return hasLock(child.props.children);
    return typeOf(child) === SettingsPanelLock && isSaid(child.props.reason);
  });
}

const isSaid = (words: ReactNode) => words != null && words !== false && words !== "";

/** Everything a panel is, whether it is a form or not. */
function usePanel(children: ReactNode): Panel {
  const id = useId();
  const [namedBy, setTitle] = useState<string>();
  const [locks, setLocks] = useState(0);
  const isLocked = locks > 0 || hasLock(children);
  const lock = useCallback(() => {
    setLocks((count) => count + 1);
    return () => setLocks((count) => count - 1);
  }, []);
  const panel = useMemo<Panel>(
    () => ({ titleId: `${id}-title`, namedBy, setTitle, lockId: `${id}-lock`, isLocked, lock }),
    [id, namedBy, isLocked, lock],
  );
  return panel;
}

function useSection(
  { tone = "default", layout = "card", ...props }: SettingsPanelProps,
  panel: Panel,
  ref: ForwardedRef<HTMLElement>,
  state?: string,
) {
  return usePart(
    "section",
    "settings-panel",
    cn(
      // The panel is the container: whether its header stands beside the rest goes by its own width.
      // A container has none from its content: without this one it is 0 wide where a parent shrinks to fit.
      "group/settings-panel @container/settings-panel w-full min-w-0 text-foreground [contain-intrinsic-inline-size:min(18rem,80vw)]",
      "scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1.5rem)]",
      holdHiddenInputs,
      frames[layout].both,
      frames[layout][tone],
    ),
    {
      ...props,
      children: <PanelContext.Provider value={panel}>{props.children}</PanelContext.Provider>,
    },
    ref,
    {
      "data-tone": tone,
      "data-layout": layout,
      "data-state": panel.isLocked ? "locked" : state,
      "aria-labelledby": props["aria-label"] ? undefined : panel.namedBy,
    },
  );
}

/**
 * One subject of a settings page, named by its title. Its `id` is an address for links. For fields that
 * are saved with a button take SettingsForm; this one is for rows that save at once, and for actions.
 */
export const SettingsPanel = forwardRef<HTMLElement, SettingsPanelProps>(function SettingsPanel(
  { children, ...props },
  ref,
) {
  const panel = usePanel(children);
  return useSection(
    {
      ...props,
      children: (
        <div data-slot="settings-panel-inner" className={innerClasses(props.layout ?? "card")}>
          {children}
        </div>
      ),
    },
    panel,
    ref,
  );
});

/** The space at the sides, which only a card has. */
const sides = "group-data-[layout=card]/settings-panel:px-6";

export type SettingsPanelHeaderProps = PartProps<"div">;

/** Holds the title and the description. */
export const SettingsPanelHeader = forwardRef<HTMLElement, SettingsPanelHeaderProps>(
  function SettingsPanelHeader(props, ref) {
    return usePart(
      "div",
      "settings-panel-header",
      cn("flex min-w-0 flex-col gap-1", sides),
      props,
      ref,
    );
  },
);

export type SettingsPanelTitleProps = PartProps<"h2">;

/** Names the panel. An `h2`; pass `render={<h3 />}` to fit the page's outline. */
export const SettingsPanelTitle = forwardRef<HTMLElement, SettingsPanelTitleProps>(
  function SettingsPanelTitle(props, ref) {
    const panel = useContext(PanelContext);
    const id = props.id ?? panel?.titleId;
    const setTitle = panel?.setTitle;
    useEffect(() => {
      setTitle?.(id);
      return () => setTitle?.(undefined);
    }, [id, setTitle]);
    return usePart(
      "h2",
      "settings-panel-title",
      "wrap-break-word font-semibold text-base text-foreground leading-snug tracking-tight",
      { ...props, id },
      ref,
    );
  },
);

export type SettingsPanelDescriptionProps = PartProps<"p">;

/** Says what the settings are for. Pass `render={<div />}` for several paragraphs. */
export const SettingsPanelDescription = forwardRef<HTMLElement, SettingsPanelDescriptionProps>(
  function SettingsPanelDescription(props, ref) {
    return usePart(
      "p",
      "settings-panel-description",
      "wrap-break-word text-pretty text-muted-foreground text-sm leading-6",
      props,
      ref,
    );
  },
);

export type SettingsPanelBodyProps = PartProps<"div">;

/** Holds the fields or the rows. In a SettingsForm it also says why something wasn't saved. */
export const SettingsPanelBody = forwardRef<HTMLElement, SettingsPanelBodyProps>(
  function SettingsPanelBody({ children, ...props }, ref) {
    const form = useContext(FormPanelContext);
    return usePart(
      "div",
      "settings-panel-body",
      cn(
        "relative flex min-w-0 flex-col gap-6",
        // Rows bring space above and below, which the panel has already.
        "[&>[data-slot=settings-list]:not([data-variant=card])]:-my-3",
        holdHiddenInputs,
        sides,
      ),
      {
        ...props,
        children: (
          <>
            {children}
            {form && (
              <>
                {/* A Save Bar says it aloud by itself. */}
                <InlineMessage
                  tone="error"
                  toneLabel={form.say.error}
                  size="md"
                  live={form.inBar ? false : "assertive"}
                >
                  {form.message}
                </InlineMessage>
                {form.hasOffer && (
                  <div
                    data-slot="settings-form-offer"
                    className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md border border-border bg-muted/50 px-3 py-2"
                  >
                    <InlineMessage tone="info">{form.say.changedElsewhere}</InlineMessage>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-auto min-h-8 max-w-full whitespace-normal"
                      onClick={form.takeOffer}
                    >
                      {form.say.takeOver}
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

export interface SettingsPanelFooterOwnProps {
  /** A hint at the start, such as who sees what is entered here. */
  note?: ReactNode | undefined;
  /** Buttons at the end. In a SettingsForm they stand before Save, which comes by itself. */
  children?: ReactNode | undefined;
}

export type SettingsPanelFooterProps = SettingsPanelFooterOwnProps &
  Omit<PartProps<"div">, keyof SettingsPanelFooterOwnProps>;

/**
 * The foot of a panel. In a SettingsForm it brings the Save button and says how saving went; without
 * one there is no button. Locked, or with nothing in it, it isn't drawn.
 */
export const SettingsPanelFooter = forwardRef<HTMLElement, SettingsPanelFooterProps>(
  function SettingsPanelFooter({ note, children, ...props }, ref) {
    const panel = useContext(PanelContext);
    const form = useContext(FormPanelContext);
    const saves = form !== null && !form.inBar && !panel?.isLocked;
    const hasActions = Children.toArray(children).length > 0;
    const footer = usePart(
      "div",
      "settings-panel-footer",
      cn(
        "flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3",
        // From edge to edge, a shade off the card: darker in light, lighter in dark.
        "group-data-[layout=card]/settings-panel:mt-1 group-data-[layout=card]/settings-panel:rounded-b-[calc(var(--radius)*1.25-1px)] group-data-[layout=card]/settings-panel:border-border group-data-[layout=card]/settings-panel:border-t group-data-[layout=card]/settings-panel:bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))] group-data-[layout=card]/settings-panel:py-4",
        sides,
      ),
      {
        ...props,
        children: (
          <>
            {isSaid(note) && (
              <div
                data-slot="settings-panel-note"
                className="wrap-break-word min-w-0 flex-[1_1_12rem] text-muted-foreground text-sm"
              >
                {note}
              </div>
            )}
            {(hasActions || saves) && (
              <div
                data-slot="settings-panel-actions"
                className="ms-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-x-3 gap-y-2"
              >
                {saves && form.told && !form.pending && (
                  <InlineMessage
                    tone={form.told === "saved" ? "success" : "default"}
                    className="text-muted-foreground"
                  >
                    {form.say[form.told]}
                  </InlineMessage>
                )}
                {children}
                {saves && (
                  <Button
                    type="submit"
                    size="sm"
                    className="wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal"
                    // Quiet and not disabled: a dead button doesn't say why it is dead.
                    variant={
                      form.changes === 0 && !form.pending
                        ? "secondary"
                        : form.tone === "danger"
                          ? "destructive"
                          : "default"
                    }
                    loading={form.pending}
                    // There may be six on a page.
                    aria-describedby={panel?.namedBy}
                  >
                    {form.say.save}
                  </Button>
                )}
              </div>
            )}
          </>
        ),
      },
      ref,
    );
    return isSaid(note) || hasActions || saves ? footer : null;
  },
);

/** The words of a SettingsLastChange. */
export interface SettingsLastChangeLabels {
  /** Default `"Last changed May 12, 2026, 2:20 PM by Priyanka"`, without `by` if nobody knows. */
  changed: (when: string, by: string | undefined) => string;
  /** Who saved it on this page. Default `"you"`. */
  you: string;
}

export interface SettingsLastChangeOwnProps {
  /** When it was last changed: a moment. Without one it says nothing until this panel is saved. */
  at?: InstantLike | null | undefined;
  /** Who did that, by their name. */
  by?: string | undefined;
  /**
   * Whether it goes over to what is saved on this page, by "you", until `at` and `by` tell of somebody
   * later. Default `true`.
   */
  follow?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<SettingsLastChangeLabels> | undefined;
  /** How the time is written. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
}

export type SettingsLastChangeProps = SettingsLastChangeOwnProps &
  Omit<PartProps<"time">, "children">;

/**
 * Says when the settings of a panel were last changed, and by whom: the `note` of a SettingsPanelFooter
 * where several people look after the same thing. It writes the whole date, which stays true for as long
 * as the page is open.
 */
export const SettingsLastChange = forwardRef<HTMLElement, SettingsLastChangeProps>(
  function SettingsLastChange(
    { at, by, follow = true, labels, locale: ownLocale, timeZone: ownZone, ...props },
    ref,
  ) {
    const own = useContext(FormPanelContext)?.savedAt ?? null;
    const { locale, timeZone } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
    // Unless somebody else has changed it since.
    const isOwn = follow && own !== null && !(by && at != null && Number(new Date(at)) > own);
    const moment = isOwn ? own : at;
    const written =
      moment != null &&
      formatDate(toWallTime(moment, timeZone), { locale, dateStyle: "medium", timeStyle: "short" });
    const who = isOwn ? (labels?.you ?? "you") : by;
    const say = labels?.changed ?? ((when, by) => `Last changed ${when}${by ? ` by ${by}` : ""}`);
    const time = usePart(
      "time",
      "settings-last-change",
      "wrap-break-word",
      { ...props, children: written && say(written, who) },
      ref,
      {
        dateTime: moment == null ? undefined : new Date(moment).toISOString(),
        // The server may be in another place, or write a date a little differently.
        suppressHydrationWarning: true,
      },
    );
    return written ? time : null;
  },
);

export interface SettingsPanelLockOwnProps {
  /** Why nothing can be changed: "Managed by your organisation". Without one the panel isn't locked. */
  reason: ReactNode;
  /** What to do about it, such as a link to the plans. */
  action?: ReactNode | undefined;
}

export type SettingsPanelLockProps = SettingsPanelLockOwnProps & Omit<PartProps<"div">, "children">;

/**
 * Says why a panel can't be changed, and locks it: a form in it sends nothing and has no Save. The
 * fields stay readable; each takes `useSettingsLock()`. Put it between the header and the body.
 */
export const SettingsPanelLock = forwardRef<HTMLElement, SettingsPanelLockProps>(
  function SettingsPanelLock({ reason, action, ...props }, ref) {
    const panel = useContext(PanelContext);
    const lock = panel?.lock;
    const locks = isSaid(reason);
    // For a lock that the panel didn't find among its children, being in a component of somebody's own.
    useIsomorphicLayoutEffect(() => (locks ? lock?.() : undefined), [locks, lock]);
    const box = usePart(
      "div",
      "settings-panel-lock",
      cn("min-w-0", sides),
      {
        ...props,
        children: (
          <div
            data-slot="settings-panel-lock-text"
            className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-muted px-3 py-2 text-foreground text-sm leading-6 forced-colors:border"
          >
            <InlineMessage
              size="md"
              icon={
                <LockIcon data-slot="settings-panel-lock-icon" className="text-muted-foreground" />
              }
              id={panel?.lockId}
              className="min-w-0 flex-[1_1_12rem]"
            >
              {reason}
            </InlineMessage>
            {isSaid(action) && (
              <span
                data-slot="settings-panel-lock-action"
                className="shrink-0 font-medium [:where(&)_:where(a:not([data-slot],.glowyx))]:text-inherit [:where(&)_:where(a:not([data-slot],.glowyx))]:underline [:where(&)_:where(a:not([data-slot],.glowyx))]:underline-offset-4"
              >
                {action}
              </span>
            )}
          </div>
        ),
      },
      ref,
    );
    return locks ? box : null;
  },
);

export interface SettingsLock {
  readOnly?: true | undefined;
  "aria-describedby"?: string | undefined;
}

/**
 * What a field spreads so that a locked panel locks it: `<Input {...useSettingsLock()} />`. It is then
 * read-only and described by the reason; in an open panel it is an empty object. Select takes
 * `readOnly` itself and its SelectTrigger the `aria-describedby`. Call it below the SettingsPanel, in a
 * component of your own.
 */
export function useSettingsLock(): SettingsLock {
  const panel = useContext(PanelContext);
  const lockId = panel?.isLocked ? panel.lockId : undefined;
  return useMemo(
    () => (lockId === undefined ? {} : { readOnly: true, "aria-describedby": lockId }),
    [lockId],
  );
}

/** The words of a SettingsForm. */
export interface SettingsFormLabels {
  /** The button. Default `"Save"`. */
  save: string;
  /** Beside it after that worked, until the next change. Default `"Saved"`. */
  saved: string;
  /** Beside it when it is pressed and nothing has changed. Default `"Nothing to save"`. */
  nothing: string;
  /** When no answer came. Default `"That wasn’t saved. Check your connection and try again."` */
  failed: string;
  /** When the server said to try later, and not why. Default `"That wasn’t saved. Wait a moment and try again."` */
  wait: string;
  /** What a Save Bar says when the server found fields that are wrong. Default `"Some fields need a look"`. */
  invalid: string;
  /** When other values were saved while somebody typed. Default `"This was changed elsewhere while you were typing."` */
  changedElsewhere: string;
  /** The button that takes them over. Default `"Show the new values"`. */
  takeOver: string;
  /** What a screen reader hears before what went wrong. Default `"Error:"`. */
  error: string;
  /** Asks before somebody leaves. Default `"Leave without saving?"`. */
  leaveTitle: string;
  /** Default `"Your changes on this page will be lost."` */
  leaveText: string;
  /** The button that changes nothing. Default `"Keep editing"`. */
  stay: string;
  /** The other one. Default `"Leave"`. */
  leave: string;
}

const words: SettingsFormLabels = {
  save: "Save",
  saved: "Saved",
  nothing: "Nothing to save",
  failed: "That wasn’t saved. Check your connection and try again.",
  wait: "That wasn’t saved. Wait a moment and try again.",
  invalid: "Some fields need a look",
  changedElsewhere: "This was changed elsewhere while you were typing.",
  takeOver: "Show the new values",
  error: "Error:",
  leaveTitle: "Leave without saving?",
  leaveText: "Your changes on this page will be lost.",
  stay: "Keep editing",
  leave: "Leave",
};

export interface SettingsFormOwnProps<Values extends object> extends SettingsPanelOwnProps {
  /**
   * Saves the values of this panel's Fields, by their names, and only when one has changed. When the
   * server keeps something else than what was typed, such as a trimmed name, return it:
   * `{ ok: true, data: { name: "Ada" } }`. What it says otherwise is as in `useFormSubmit`.
   */
  action: SubmitAction<Values, Partial<Values>>;
  /**
   * What is saved now, by the names of the Fields. When a value changes, its field follows, unless
   * somebody has typed in it: theirs stays, and a line offers the new one. Where rows come and go, pass
   * `[]` for one that is gone: `"links[2]": links[2] ?? []`.
   */
  values?: Partial<Values> | undefined;
  /**
   * `button` saves with a button in the SettingsPanelFooter. `bar` leaves it to one Save Bar for the
   * page: `<SaveBar {...useSettingsBar()} />`. Default `"button"`.
   */
  save?: "button" | "bar" | undefined;
  /** Whether to ask before somebody leaves with changes: once for all panels of the page. Default `true`. */
  guard?: boolean | undefined;
  /** The app's router, for `guard`. Next.js's `useRouter()` fits as it is. */
  router?: LeaveRouter | undefined;
  /** The words, for another language, or to say what is saved. */
  labels?: Partial<SettingsFormLabels> | undefined;
  /**
   * The parts, or a function that draws them from the first `values`. Controls take no other
   * `defaultValue` later, and this one stays the same.
   */
  children?: (ReactNode | ((values: Partial<Values>) => ReactNode)) | undefined;
}

export type SettingsFormProps<Values extends object = Record<string, unknown>> =
  SettingsFormOwnProps<Values> &
    Omit<PartProps<"section">, keyof SettingsFormOwnProps<Values> | "onSubmit" | "render">;

const EVENTS = ["input", "change", "click", "keyup", "reset"];
/** What a control changes on the page when it changes what it sends. */
const MARKS = ["value", "checked", "name", "disabled", "aria-checked"];

/**
 * A panel that is a form of its own: Save sends its values alone, and what was typed in the panels
 * beside it stays. It takes the same parts as a SettingsPanel.
 */
export const SettingsForm = forwardRef(function SettingsForm<Values extends object>(
  {
    action,
    values,
    save = "button",
    guard = true,
    router,
    labels,
    children,
    ...props
  }: SettingsFormProps<Values>,
  ref: ForwardedRef<HTMLElement>,
) {
  const say = { ...words, ...labels };
  const id = `${useId()}-form`;
  const inBar = save === "bar";
  const { tone = "default", layout = "card" } = props;
  const [initial] = useState(values);
  const content = typeof children === "function" ? children(initial ?? {}) : children;
  const panel = usePanel(content);
  const { isLocked } = panel;
  const { announce, region } = useAnnounce({ delay: 200 });

  const element = useRef<HTMLFormElement>(null);
  /** What is saved, as the form would send it. */
  const saved = useRef<FormSnapshot | null>(null);
  /** What was sent last. */
  const sent = useRef<FormSnapshot>(new Map());
  /** The names that the last save changed, each until the server's own value for it comes. */
  const awaited = useRef(new Set<string>());
  const changed = useRef<readonly string[]>([]);
  /** Whether anybody has used it since. A field that comes before that belongs to what is saved. */
  const isTouched = useRef(false);
  /** The same since it was sent. The key that sent it comes up after that, so `keyup` isn't meant. */
  const isUsed = useRef(false);
  const [changes, setChanges] = useState(0);
  const [told, setTold] = useState<"saved" | "nothing" | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  /** The names whose newer values are offered. */
  const [offered, setOffered] = useState<readonly string[]>([]);

  /** Compares now. Returns how many fields differ. */
  const look = useStableCallback(() => {
    const form = element.current;
    if (!form || !saved.current) return 0;
    if (!isTouched.current) {
      const late = [...takeFormSnapshot(form)].filter(([name]) => !saved.current?.has(name));
      if (late.length > 0) saved.current = withTexts(saved.current, new Map(late));
    }
    changed.current = changedIn(form, saved.current, changed.current);
    const names = changed.current;
    setChanges(names.length);
    if (names.length > 0) setTold(null);
    // Somebody has typed the new value themselves.
    setOffered((last) => {
      const rest = last.filter((name) => names.includes(name));
      return rest.length === last.length ? last : rest;
    });
    return names.length;
  });

  /** Takes in what the server has now. Writes it into fields that nobody has changed. */
  const take = useStableCallback((news: ReadonlyMap<string, SentTexts>) => {
    const form = element.current;
    if (!form || !saved.current) return;
    const now = takeFormSnapshot(form);
    const write = new Map<string, SentTexts>();
    const offers: string[] = [];
    for (const [name, texts] of news) {
      const before = saved.current.get(name);
      // The answer to what they sent themselves, while they typed on, is nobody else's change.
      const isAnswer = awaited.current.delete(name);
      if (hasSameTexts(texts, before)) continue;
      const own = now.get(name);
      if (hasSameTexts(own, before)) write.set(name, texts);
      // A row may have come or gone with them already.
      else if (!isAnswer && !hasSameTexts(own, texts)) offers.push(name);
    }
    saved.current = withTexts(saved.current, news);
    if (write.size > 0) {
      const wasTouched = isTouched.current;
      restoreFormSnapshot(form, withTexts(now, write));
      isTouched.current = wasTouched;
    }
    if (offers.length > 0) {
      setOffered((last) => [...new Set([...last, ...offers])]);
      announce(say.changedElsewhere);
    }
    look();
  });

  const { submit, pending, errors, message, retryAt, reset } = useFormSubmit<
    Values,
    Partial<Values>
  >(
    (given, options) => {
      // Here and not in the press: a second one while it is under way sends nothing.
      if (element.current) sent.current = takeFormSnapshot(element.current);
      isUsed.current = false;
      return action(given, options);
    },
    {
      offlineMessage: say.failed,
      onDone: (data) => {
        const form = element.current;
        if (!form) return;
        awaited.current = new Set(changedNames(saved.current ?? new Map(), sent.current));
        saved.current = sent.current;
        // What was switched on meanwhile is a change, and no field that has come with the answer.
        isTouched.current = isUsed.current;
        setOffered([]);
        setTold("saved");
        setSavedAt(Date.now());
        if (!inBar) announce(say.saved);
        if (data && typeof data === "object") take(textsIn(form, data, saved.current));
        else look();
      },
    },
  );

  // Not while it saves: until the answer is there, nobody knows whether they are the answer.
  const known = useRef(values);
  useEffect(() => {
    const form = element.current;
    if (pending || !form || !values || known.current === values) return;
    const before: Partial<Values> = known.current ?? {};
    known.current = values;
    const news = [...textsIn(form, values, saved.current)].filter(
      ([name, texts]) => !hasSameTexts(texts, textsFor(form, name, before[name as keyof Values])),
    );
    if (news.length > 0) take(new Map(news));
  });

  useEffect(() => {
    const form = element.current;
    if (!form) return;
    // Once: a page that was hidden for a while comes back with what was typed.
    saved.current ??= takeFormSnapshot(form);
    let frame = 0;
    const lookSoon = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => look());
    };
    const onEvent = ({ target, type }: Event) => {
      if (form.contains(target as Node) || (target as HTMLInputElement).form === form) {
        isTouched.current = true;
        if (type !== "keyup") isUsed.current = true;
      }
      lookSoon();
    };
    // On the page: the popup of a Select isn't in the form.
    const page = form.ownerDocument;
    for (const type of EVENTS) page.addEventListener(type, onEvent, true);
    const observer = new MutationObserver(lookSoon);
    observer.observe(form, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: MARKS,
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const type of EVENTS) page.removeEventListener(type, onEvent, true);
    };
  }, [look]);

  const discard = useStableCallback(() => {
    const form = element.current;
    if (!form) return;
    reset();
    form.reset();
    // Controls that aren't the browser's own start again after the event. Twice, since one field may
    // bring another.
    const restore = (again: boolean) =>
      setTimeout(() => {
        if (saved.current) restoreFormSnapshot(form, saved.current);
        if (look() > 0 && again) restore(false);
      }, 0);
    restore(true);
  });

  const takeOffer = () => {
    const form = element.current;
    if (!form || !saved.current) return;
    const news = offered.map((name) => [name, saved.current?.get(name) ?? []] as const);
    restoreFormSnapshot(form, withTexts(takeFormSnapshot(form), new Map(news)));
    // The button goes, and the focus with it would be nowhere.
    const [first] = offered;
    const field = first === undefined ? null : form.elements.namedItem(first);
    (field instanceof RadioNodeList ? (field[0] as HTMLElement) : (field as HTMLElement))?.focus();
    look();
  };

  const isWrong = Object.keys(errors).length > 0;
  const problem = message ?? (retryAt === null ? null : say.wait);
  const error = pending ? null : (problem ?? (isWrong ? say.invalid : null));
  const guards = guard && !inBar;
  // What a lock keeps from being saved is no reason to stay.
  const unsaved = isLocked ? 0 : changes;
  useEffect(() => {
    tellSettingsForm({ id, inBar, guards, changes: unsaved, saving: pending, error, discard });
  }, [id, inBar, guards, unsaved, pending, error, discard]);
  useEffect(() => () => forgetSettingsForm(id), [id]);

  const isAsking = useSyncExternalStore(
    settingsForms.subscribe,
    () => askingForm() === id,
    () => false,
  );
  const { blocked, proceed, stay } = useLeaveGuard(isAsking, { router });
  // Nobody is asked before something has changed, so the question comes then, and not with the page.
  const [Question, setQuestion] = useState<typeof SettingsLeave | null>(null);
  const mayAsk = guards && changes > 0;
  const isHeld = blocked !== null;
  const askPlainly = useStableCallback(() => {
    if (window.confirm(`${say.leaveTitle}\n${say.leaveText}`)) proceed();
    else stay();
  });
  useEffect(() => {
    if (Question || !(mayAsk || isHeld)) return;
    import("../../lib/settings-leave.js").then(
      (loaded) => setQuestion(() => loaded.SettingsLeave),
      // As without a network. Whoever wants to leave then is asked by the browser.
      () => isHeld && element.current && askPlainly(),
    );
  }, [Question, mayAsk, isHeld, askPlainly]);

  let state = "clean";
  if (pending) state = "saving";
  else if (error) state = "error";
  else if (changes > 0) state = "changed";
  else if (told === "saved") state = "saved";

  const parts: FormPanel = {
    say,
    tone,
    inBar,
    changes,
    pending,
    message: pending ? null : problem,
    told,
    savedAt,
    hasOffer: offered.length > 0 && !pending,
    takeOffer,
  };

  return useSection(
    {
      ...props,
      children: (
        <FormPanelContext.Provider value={parts}>
          <Form
            ref={element}
            id={id}
            className={innerClasses(layout)}
            errors={errors}
            onFormSubmit={(given) => {
              if (isLocked) return;
              if (look() > 0) {
                setTold(null);
                submit(given as Values);
              } else if (!inBar) {
                setTold("nothing");
                announce(say.nothing);
              }
            }}
          >
            {content}
          </Form>
          {region}
          {Question && <Question open={isHeld} words={say} onStay={stay} onLeave={proceed} />}
        </FormPanelContext.Provider>
      ),
    },
    panel,
    ref,
    state,
  );
}) as <Values extends object = Record<string, unknown>>(
  props: SettingsFormProps<Values> & RefAttributes<HTMLElement>,
) => ReactElement;

/**
 * How many fields of this page's SettingsForms differ from what is saved, for a mark beside the page's
 * name in a list of settings pages. Nothing that a lock keeps from being saved counts.
 */
export function useSettingsChanges(): number {
  const all = useSyncExternalStore(
    settingsForms.subscribe,
    settingsForms.get,
    settingsForms.getOnServer,
  );
  return all.reduce((sum, { changes }) => sum + changes, 0);
}

/**
 * Joins every SettingsForm of the page with `save="bar"` for one Save Bar, which stands outside of
 * them: `<SaveBar {...useSettingsBar()} />`. Each panel that has changed saves by its own `action`.
 */
export function useSettingsBar(): Pick<
  SaveBarProps,
  "forms" | "dirty" | "saving" | "error" | "onDiscard" | "guard"
> {
  const all = useSyncExternalStore(
    settingsForms.subscribe,
    settingsForms.get,
    settingsForms.getOnServer,
  );
  const own = all.filter(({ inBar }) => inBar);
  const dirty = own.filter(({ changes }) => changes > 0);
  return {
    forms: dirty.map(({ id }) => id),
    dirty: dirty.reduce((sum, { changes }) => sum + changes, 0),
    saving: own.some(({ saving }) => saving),
    error: own.find(({ error }) => error)?.error ?? undefined,
    onDiscard: () => {
      for (const { discard } of dirty) discard();
    },
    // A panel with a Save of its own asks for the whole page already.
    guard: !askingForm(),
  };
}
