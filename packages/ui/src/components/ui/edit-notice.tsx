"use client";

import { cn } from "cn";
import { EyeIcon, FileClockIcon, LockIcon, PencilIcon, Trash2Icon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FormEvent,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { statusChip } from "../../lib/status-styles.js";
import { type Tone, toneChip, toneSurfaces } from "../../lib/tone-styles.js";
import { Alert, AlertDescription } from "./alert.js";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { ConfirmDialog } from "./confirm.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
} from "./dialog.js";
import { DialogBody } from "./dialog-layout.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { RelativeTime, type RelativeTimeProps } from "./relative-time.js";
import { ShowMore } from "./show-more.js";

export type EditNoticeStatus = "viewing" | "editing" | "locked" | "changed" | "deleted";

export interface EditNoticePerson {
  id: string;
  name: string;
  /** Their picture. Without one it shows their initials. */
  src?: string | undefined;
}

/** What the notice says. `who` is the names, or `somebody`; `count` is how many people they are. */
export interface EditNoticeLabels {
  /** Default "Ana", "Ana and Ben" and "Ana, Ben and 3 others". */
  names: (names: readonly string[]) => string;
  /** In place of the names when there are no people. Default "Somebody". */
  somebody: string;
  /** Default "Ana is looking at this too". */
  viewing: (who: string, count: number) => string;
  /** Default "Ana is editing this". */
  editing: (who: string, count: number) => string;
  /** Default "Ana is editing this, so you can only read it". */
  locked: (who: string, count: number) => string;
  /** Default "Ana saved a newer version". */
  changed: (who: string, count: number) => string;
  /** Default "Ana deleted this". */
  deleted: (who: string, count: number) => string;
  /** Goes around `since` while somebody is there. Default "started 5 minutes ago". */
  started: (time: ReactNode) => ReactNode;
  /** Default "Ask for it". */
  request: string;
  /** The same button once it was pressed. Default "Asked". */
  requested: string;
  /** Default "Take over". */
  takeOver: string;
  /** The question before that. Default "Take over from Ana?". */
  takeOverTitle: (who: string) => string;
  /** Default "What Ana hasn't saved yet may be lost.". */
  takeOverText: (who: string) => ReactNode;
  /** Default "Cancel". */
  cancel: string;
  /** Default "Load new version". */
  reload: string;
  /** Default "Compare". */
  compare: string;
  /** Default "Keep mine". */
  keep: string;
  /** Default "Copy my work". */
  copy: string;
  /** The same button once it was pressed. Default "Copied". */
  copied: string;
  /** Said when a handler fails without a message. Default "That didn't work. Try again.". */
  failed: string;
}

/** A promise makes the button load until it settles. If it rejects, the notice says the error's message. */
type Handler = (() => unknown) | undefined;

export interface EditNoticeOwnProps {
  /**
   * What is going on. `null` shows nothing. A change is drawn once it has lasted for a second, `locked`
   * and `deleted` at once.
   */
  status: EditNoticeStatus | null;
  /** Who it is. */
  people?: readonly EditNoticePerson[] | undefined;
  /** Since when they are there, or when they saved. */
  since?: RelativeTimeProps["value"] | undefined;
  /** `"bar"` goes across the width of what it stands in. Default `"inline"`. */
  variant?: "inline" | "bar" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** With `locked`: asks the person for it. */
  onRequest?: Handler | undefined;
  /** With `locked`: takes it over, after a question. */
  onTakeOver?: Handler | undefined;
  /** With `changed`: puts the new version in place of what is on the page. */
  onReload?: Handler | undefined;
  /** With `changed`: shows the two versions, as in EditConflictDialog. */
  onCompare?: Handler | undefined;
  /** With `changed`: goes on with one's own. */
  onKeep?: Handler | undefined;
  /** With `deleted`: copies what one had written. */
  onCopy?: Handler | undefined;
  /** Its words, for another language. */
  labels?: Partial<EditNoticeLabels> | undefined;
  /** The language of the time. */
  locale?: RelativeTimeProps["locale"] | undefined;
  /** The time on the server, so that its HTML says "5 minutes ago" already. */
  now?: RelativeTimeProps["now"] | undefined;
}

export type EditNoticeProps = EditNoticeOwnProps &
  Omit<PartProps<"div">, keyof EditNoticeOwnProps | "children">;

const is = (count: number) => (count === 1 ? "is" : "are");

const noticeLabels: EditNoticeLabels = {
  names: (names) => {
    const rest = names.length - 2;
    if (rest <= 0) return names.join(" and ");
    if (rest === 1) return `${names[0]}, ${names[1]} and ${names[2]}`;
    return `${names[0]}, ${names[1]} and ${rest} others`;
  },
  somebody: "Somebody",
  viewing: (who, count) => `${who} ${is(count)} looking at this too`,
  editing: (who, count) => `${who} ${is(count)} editing this`,
  locked: (who, count) => `${who} ${is(count)} editing this, so you can only read it`,
  changed: (who) => `${who} saved a newer version`,
  deleted: (who) => `${who} deleted this`,
  started: (time) => <>started {time}</>,
  request: "Ask for it",
  requested: "Asked",
  takeOver: "Take over",
  takeOverTitle: (who) => `Take over from ${who}?`,
  takeOverText: (who) => `What ${who} hasn’t saved yet may be lost.`,
  cancel: "Cancel",
  reload: "Load new version",
  compare: "Compare",
  keep: "Keep mine",
  copy: "Copy my work",
  copied: "Copied",
  failed: "That didn’t work. Try again.",
};

type Action = "request" | "takeOver" | "reload" | "compare" | "keep" | "copy";

const looks: Record<
  EditNoticeStatus,
  { tone: Tone; icon: typeof LockIcon; actions: readonly Action[] }
> = {
  viewing: { tone: "default", icon: EyeIcon, actions: [] },
  editing: { tone: "info", icon: PencilIcon, actions: [] },
  locked: { tone: "warning", icon: LockIcon, actions: ["request", "takeOver"] },
  changed: { tone: "brand", icon: FileClockIcon, actions: ["reload", "compare", "keep"] },
  deleted: { tone: "error", icon: Trash2Icon, actions: ["copy"] },
};

/** They stop somebody who is typing, so they don't wait. */
const isUrgent = (status: EditNoticeStatus | null) => status === "locked" || status === "deleted";

const noticeClasses = {
  base: "wrap-break-word relative flex min-w-0 flex-wrap items-center focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  variant: {
    inline: "w-fit max-w-full rounded-(--glowyx-edit-notice-radius,--theme(--radius-lg))",
    bar: "w-full border-x-0 focus-visible:ring-inset",
  },
  size: {
    sm: "gap-x-2.5 gap-y-1.5 px-3 py-1.5 text-[0.8125rem] leading-5",
    md: "gap-x-3 gap-y-2 px-4 py-2.5 text-sm leading-6",
  },
  // The avatars and the icon are 24px high: as high as a line, or a little more than a small one.
  content: {
    base: "flex min-w-0 max-w-full flex-auto flex-wrap items-start",
    sm: "gap-x-2.5 gap-y-1.5 [&>:first-child]:-my-0.5",
    md: "gap-x-3 gap-y-1",
  },
  // Under the icon where it would have less room than this, as with large text on a phone.
  text: "min-w-[min(8rem,100%)] flex-1",
};
const smallButton = "h-7 px-3 text-xs";

/** Its regions for screen readers take no room, nor can they make a box around them scroll. */
const apart = { position: "fixed" } as const;

function messageOf(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" && message ? message : fallback;
}

/**
 * Says that somebody else is looking at, editing or has changed what one works on. It changes nothing by
 * itself: who is there, and what is on the server, come from the app.
 */
export const EditNotice = forwardRef<HTMLDivElement, EditNoticeProps>(function EditNotice(
  {
    status,
    people = [],
    since,
    variant = "inline",
    size = "md",
    onRequest,
    onTakeOver,
    onReload,
    onCompare,
    onKeep,
    onCopy,
    labels,
    locale,
    now,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...noticeLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);

  // What is drawn. The colleague who reloads the page is away for a moment, and back.
  const live = { key: [status, ...people.map(({ id }) => id)].join(" "), status, people, since };
  const [drawn, setDrawn] = useState(live);
  /** The notice one has answered: what comes after it is the answer, and nothing to wait for. */
  const [answered, setAnswered] = useState<string | null>(null);
  const isNew = live.key !== drawn.key;
  const atOnce = isNew && (isUrgent(status) || answered === drawn.key);
  if (atOnce) setDrawn(live);
  const catchUp = useStableCallback(() => setDrawn(live));
  // biome-ignore lint/correctness/useExhaustiveDependencies: each other status waits anew
  useEffect(() => {
    if (!isNew || atOnce) return;
    const timer = setTimeout(catchUp, 1000);
    return () => clearTimeout(timer);
  }, [live.key, isNew, atOnce, catchUp]);
  const shown = isNew ? drawn : live;

  const names = shown.people.map(({ name }) => name || words.somebody);
  const who = names.length > 0 ? words.names(names) : words.somebody;
  const sentence = shown.status && words[shown.status](who, Math.max(names.length, 1));

  const { announce: say, region } = useAnnounce({ delay: 100 });
  const { announce: interrupt, region: alert } = useAnnounce({ delay: 0, politeness: "assertive" });
  const spoken = useRef(shown.key);
  const speak = useStableCallback(() => {
    say(isUrgent(shown.status) ? "" : (sentence ?? ""));
    interrupt(isUrgent(shown.status) ? (sentence ?? "") : "");
  });
  // What the page begins with is read in its place, as everything else.
  useEffect(() => {
    if (spoken.current === shown.key) return;
    spoken.current = shown.key;
    speak();
  }, [shown.key, speak]);

  useFocusHandover(root, shown.key, () => root.current?.querySelector("button") ?? root.current);

  const handlers: Record<Action, Handler> = {
    request: onRequest,
    takeOver: onTakeOver,
    reload: onReload,
    compare: onCompare,
    keep: onKeep,
    copy: onCopy,
  };
  /** What became of the last press, and in which notice. */
  const [last, setLast] = useState<{ key: string; action: Action; failure?: string } | null>(null);
  const { run, pending } = useAsyncAction(
    async (_, action: Action) => {
      setLast({ key: shown.key, action });
      await handlers[action]?.();
    },
    {
      onSuccess(_, action) {
        setAnswered(shown.key);
        if (action === "request") say(words.requested);
        if (action === "copy") say(words.copied);
      },
      onError(error, action) {
        const failure = messageOf(error, words.failed);
        setLast({ key: shown.key, action, failure });
        interrupt(failure);
      },
    },
  );
  const mine = last?.key === shown.key ? last : null;
  const done = mine && !pending && mine.failure === undefined ? mine.action : null;

  const look = shown.status && looks[shown.status];
  const Icon = look?.icon;
  const isThere = shown.status === "viewing" || shown.status === "editing";
  const button = { size: "sm", className: size === "sm" ? smallButton : undefined } as const;

  const children = (
    <>
      {/* An open modal dialog hides the page around it from screen readers, but not what has aria-live. */}
      <span data-slot="edit-notice-status" aria-live="polite" style={apart}>
        {region}
        {alert}
      </span>
      {look && Icon && (
        <>
          {/* In a narrow place the buttons go below first, and only then does the sentence wrap. */}
          <div
            data-slot="edit-notice-content"
            className={cn(noticeClasses.content.base, noticeClasses.content[size])}
          >
            {isThere && shown.people.length > 0 ? (
              <AvatarGroup
                data-slot="edit-notice-people"
                aria-hidden="true"
                className="[&>*]:ring-card"
              >
                {shown.people.slice(0, 3).map(({ id, name, src }) => (
                  <Avatar key={id} size="xs">
                    {src && <AvatarImage src={src} alt="" />}
                    <AvatarFallback>{initialsOf(name)}</AvatarFallback>
                  </Avatar>
                ))}
              </AvatarGroup>
            ) : (
              <span
                data-slot="edit-notice-icon"
                aria-hidden="true"
                className={cn(statusChip, toneChip[look.tone])}
              >
                <Icon />
              </span>
            )}
            <div data-slot="edit-notice-text" className={noticeClasses.text}>
              {sentence}
              {since != null && (
                <span data-slot="edit-notice-since" className="text-muted-foreground">
                  {" · "}
                  {((time) => (isThere || shown.status === "locked" ? words.started(time) : time))(
                    <RelativeTime value={shown.since} locale={locale} now={now} />,
                  )}
                </span>
              )}
              {mine?.failure !== undefined && (
                <span data-slot="edit-notice-error" className="block text-destructive">
                  {mine.failure}
                </span>
              )}
            </div>
          </div>
          {look.actions.some((action) => handlers[action]) && (
            <div data-slot="edit-notice-actions" className="flex flex-wrap items-center gap-1.5">
              {look.actions.map((action) => {
                if (!handlers[action]) return null;
                if (action === "takeOver") {
                  return (
                    <ConfirmDialog
                      key={action}
                      title={words.takeOverTitle(who)}
                      description={words.takeOverText(who)}
                      action={words.takeOver}
                      cancel={words.cancel}
                      labels={{ failed: words.failed }}
                      onConfirm={async () => {
                        await handlers.takeOver?.();
                        setAnswered(shown.key);
                      }}
                    >
                      <Button {...button} variant="outline" disabled={pending}>
                        {words.takeOver}
                      </Button>
                    </ConfirmDialog>
                  );
                }
                const asked = action === "request" && done === action;
                const label =
                  done === action && action === "request"
                    ? words.requested
                    : done === action && action === "copy"
                      ? words.copied
                      : words[action];
                return (
                  <Button
                    key={action}
                    {...button}
                    variant={action === "keep" ? "ghost" : "outline"}
                    loading={pending && mine?.action === action}
                    // Asked once is enough. The focus stays on it.
                    disabled={asked || (pending && mine?.action !== action)}
                    focusableWhenDisabled
                    onClick={() => void run(action)}
                  >
                    {label}
                  </Button>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );

  return usePart(
    "div",
    "edit-notice",
    look
      ? cn(
          noticeClasses.base,
          toneSurfaces.soft[look.tone],
          noticeClasses.variant[variant],
          noticeClasses.size[size],
        )
      : // It stays for its live region, and out of the way of a gap in the row it stands in.
        "absolute focus-visible:outline-hidden",
    { ...props, className: look ? className : undefined, children },
    ref as ForwardedRef<HTMLElement>,
    // The focus goes to it when the button that had it is gone.
    {
      tabIndex: -1,
      "data-status": shown.status ?? undefined,
      "data-variant": variant,
      "data-size": size,
    },
  );
});

export type EditConflictSide = "mine" | "theirs";

export interface EditConflictField {
  name: string;
  label: string;
  /** What it was when one began. */
  base: unknown;
  /** What one has made of it. */
  mine: unknown;
  /** What is on the server now. */
  theirs: unknown;
  /** Draws a value that is more than a text or a number. */
  render?: ((value: unknown) => ReactNode) | undefined;
}

export interface EditConflictLabels {
  /** Default "Choose what to keep". */
  title: string;
  /** Default "Ana saved a newer version, with other changes to the same fields.". */
  description: (who: string) => ReactNode;
  /** In place of the description when no field was changed on both sides. */
  none: ReactNode;
  /** Says what needs no choice. Default "2 other changes fit in, and are kept.". */
  merged: (count: number) => ReactNode;
  /** Default "Yours". */
  mine: string;
  /** Default "Ana’s", and "Theirs" without a name. */
  theirs: (name: string | undefined) => string;
  /** In place of the name when there is none. Default "Somebody". */
  somebody: string;
  /** Stands for a value that is empty. Default "Empty". */
  empty: string;
  /** Said when something isn't chosen yet. Default "Still to choose: Title, Price". */
  missing: (labels: readonly string[]) => string;
  /** Default "Save". */
  save: string;
  /** Default "Cancel". */
  cancel: string;
  /** The button under a long value. Default "Show more". */
  more: string;
  /** Default "Show less". */
  less: string;
  /** Said when `onResolve` fails without a message. Default "That didn't work. Try again.". */
  failed: string;
}

export interface EditConflictDialogProps
  extends Pick<DialogProps, "open" | "defaultOpen" | "onOpenChange" | "onOpenChangeComplete"> {
  /** Every field of the record. Only those that both changed are asked about. */
  fields: readonly EditConflictField[];
  /** Which side was chosen for each field, by its name, when you hold that yourself. */
  value?: Readonly<Record<string, EditConflictSide>> | undefined;
  /** What is chosen at first. Default: nothing. */
  defaultValue?: Readonly<Record<string, EditConflictSide>> | undefined;
  /** Called with all choices when one is made. */
  onValueChange?: ((value: Readonly<Record<string, EditConflictSide>>) => void) | undefined;
  /**
   * Saves. Called with a value for every field, by its name. With a promise the dialog stays until that
   * settles, and says the error's message if it rejects.
   */
  onResolve?: ((values: Record<string, unknown>) => unknown) | undefined;
  /** Whose the newer version is. */
  theirName?: string | undefined;
  /** Its words, for another language. */
  labels?: Partial<EditConflictLabels> | undefined;
  /** What opens it, such as a Button. Leave it out when you control `open`. */
  children?: ReactElement | undefined;
  /** Classes of the dialog's box. */
  className?: string | undefined;
}

const conflictLabels: EditConflictLabels = {
  title: "Choose what to keep",
  description: (who) => `${who} saved a newer version, with other changes to the same fields.`,
  none: "Your changes and the newer version fit together. Everything is kept.",
  merged: (count) =>
    count === 1
      ? "One other change fits in, and is kept."
      : `${count} other changes fit in, and are kept.`,
  mine: "Yours",
  theirs: (name) => (name ? `${name}’s` : "Theirs"),
  somebody: "Somebody",
  empty: "Empty",
  missing: (labels) => `Still to choose: ${labels.join(", ")}`,
  save: "Save",
  cancel: "Cancel",
  more: "Show more",
  less: "Show less",
  failed: "That didn’t work. Try again.",
};

/** Also lists, dates and objects with the same in them. */
function isSame(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

function isEmpty(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    (Array.isArray(value) && value.length === 0) ||
    (typeof value === "string" && value.trim() === "")
  );
}

function draw({ render }: EditConflictField, value: unknown): ReactNode {
  if (render) return render(value);
  return Array.isArray(value) ? value.join(", ") : String(value);
}

const cardClasses = [
  "relative flex min-w-0 flex-col gap-1.5 rounded-lg border border-input bg-card p-3 text-sm",
  "transition-[border-color,background-color] duration-150 motion-reduce:transition-none hover:bg-muted/50",
  // The chosen one has a thicker line, and the dot of its radio button: not only a colour.
  "has-data-checked:border-primary has-data-checked:inset-ring has-data-checked:inset-ring-primary",
].join(" ");

type Actions = NonNullable<
  NonNullable<ComponentPropsWithoutRef<typeof Dialog>["actionsRef"]>["current"]
>;

/** Asks, field by field, whose change to keep, when two people have changed the same record. */
export function EditConflictDialog({
  open,
  defaultOpen,
  onOpenChange,
  onOpenChangeComplete,
  children,
  className,
  ...form
}: EditConflictDialogProps) {
  const actions = useRef<Actions | null>(null);
  const saving = useRef(false);
  const setSaving = (now: boolean) => {
    saving.current = now;
  };
  return (
    <Dialog
      open={open}
      defaultOpen={defaultOpen}
      actionsRef={actions}
      onOpenChange={(next, details) => {
        // Closing it now would look as if that had been stopped.
        if (!next && saving.current) details.cancel();
        else onOpenChange?.(next, details);
      }}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      {children && <DialogTrigger render={children} />}
      <DialogContent size="lg" scroll="body" className={className}>
        {/* It goes with the dialog, so that the next opening starts with nothing chosen. */}
        <ConflictForm {...form} setSaving={setSaving} close={() => actions.current?.close()} />
      </DialogContent>
    </Dialog>
  );
}

interface ConflictFormProps
  extends Pick<
    EditConflictDialogProps,
    "fields" | "value" | "defaultValue" | "onValueChange" | "onResolve" | "theirName" | "labels"
  > {
  setSaving: (now: boolean) => void;
  close: () => void;
}

function ConflictForm({
  fields,
  value,
  defaultValue = {},
  onValueChange,
  onResolve,
  theirName,
  labels,
  setSaving,
  close,
}: ConflictFormProps) {
  const words = { ...conflictLabels, ...labels };
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [chosen, setChosen] = useControllableState({ value, defaultValue, onValueChange });
  const [asked, setAsked] = useState(false);
  const { announce, region } = useAnnounce({ delay: 0, politeness: "assertive" });

  const changedByMe = fields.filter(({ base, mine }) => !isSame(base, mine));
  const conflicts = changedByMe.filter(
    ({ base, mine, theirs }) => !isSame(base, theirs) && !isSame(mine, theirs),
  );
  const merged =
    fields.filter(({ base, mine, theirs }) => !isSame(base, mine) || !isSame(base, theirs)).length -
    conflicts.length;
  const open = conflicts.filter(({ name }) => chosen[name] === undefined);
  const problem = asked && open.length > 0 ? words.missing(open.map(({ label }) => label)) : null;

  const { run, pending, error } = useAsyncAction(
    async () => {
      const values = fields.map((field) => {
        const side =
          chosen[field.name] !== undefined && conflicts.includes(field)
            ? chosen[field.name]
            : changedByMe.includes(field)
              ? "mine"
              : "theirs";
        return [field.name, side === "mine" ? field.mine : field.theirs];
      });
      setSaving(true);
      try {
        await onResolve?.(Object.fromEntries(values));
      } finally {
        setSaving(false);
      }
    },
    { onSuccess: close, failedMessage: words.failed },
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    // React hands it on to a form around the trigger, although the dialog isn't in it.
    event.stopPropagation();
    const first = open[0];
    if (!first) {
      void run();
      return;
    }
    setAsked(true);
    announce(words.missing(open.map(({ label }) => label)));
    const groups = form.current?.querySelectorAll("[data-slot=edit-conflict-field]");
    const group = groups?.[conflicts.indexOf(first)];
    group?.querySelector<HTMLElement>("[role=radio]")?.focus();
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={submit}
      data-slot="edit-conflict-form"
      className="contents"
    >
      <DialogHeader>
        <DialogTitle>{words.title}</DialogTitle>
        <DialogDescription>
          {conflicts.length > 0 ? words.description(theirName || words.somebody) : words.none}
        </DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-5">
        {merged > 0 && conflicts.length > 0 && (
          <p data-slot="edit-conflict-merged" className="m-0 text-muted-foreground text-sm">
            {words.merged(merged)}
          </p>
        )}
        {conflicts.map((field, index) => {
          const at = `${id}-${index}`;
          const isMissing = asked && chosen[field.name] === undefined;
          return (
            <div
              key={field.name}
              data-slot="edit-conflict-field"
              className="flex min-w-0 flex-col gap-2"
            >
              <span id={at} data-slot="edit-conflict-label" className="font-medium text-sm">
                {field.label}
              </span>
              <RadioGroup<EditConflictSide | null>
                aria-labelledby={at}
                value={chosen[field.name] ?? null}
                onValueChange={(side) => {
                  if (side) setChosen((all) => ({ ...all, [field.name]: side }));
                }}
                disabled={pending}
                className="grid grid-cols-1 gap-2 sm:grid-cols-2"
              >
                {(["mine", "theirs"] as const).map((side) => (
                  <div key={side} data-slot="edit-conflict-value" className={cardClasses}>
                    {/* The label covers the card, so that a press anywhere on it chooses. */}
                    <label
                      data-slot="edit-conflict-side"
                      className="flex cursor-(--glowyx-cursor-action,pointer) items-center gap-2 font-medium text-muted-foreground after:absolute after:inset-0 has-data-checked:text-foreground"
                    >
                      <RadioGroupItem
                        value={side}
                        aria-invalid={isMissing || undefined}
                        aria-describedby={`${at}-${side}`}
                        className="relative z-1"
                      />
                      {side === "mine" ? words.mine : words.theirs(theirName)}
                    </label>
                    {isEmpty(field[side]) ? (
                      <span
                        id={`${at}-${side}`}
                        data-slot="edit-conflict-empty"
                        className="text-muted-foreground italic"
                      >
                        {words.empty}
                      </span>
                    ) : (
                      <ShowMore
                        lines={6}
                        size="sm"
                        moreLabel={words.more}
                        lessLabel={words.less}
                        className="wrap-anywhere min-w-0 whitespace-pre-line [&_a]:relative [&_a]:z-1 [&_button]:relative [&_button]:z-1"
                      >
                        {/* Without the button's words, which are no part of the value. */}
                        <span id={`${at}-${side}`} data-slot="edit-conflict-content">
                          {draw(field, field[side])}
                        </span>
                      </ShowMore>
                    )}
                  </div>
                ))}
              </RadioGroup>
            </div>
          );
        })}
        {error != null && (
          <Alert variant="error" size="sm">
            <AlertDescription>{messageOf(error, words.failed)}</AlertDescription>
          </Alert>
        )}
      </DialogBody>
      <DialogFooter>
        <span data-slot="edit-conflict-status" style={apart}>
          {region}
        </span>
        {problem && (
          <p
            data-slot="edit-conflict-missing"
            className="m-0 me-auto min-w-0 max-sm:order-last self-center text-destructive text-sm"
          >
            {problem}
          </p>
        )}
        <DialogClose render={<Button type="button" variant="outline" disabled={pending} />}>
          {words.cancel}
        </DialogClose>
        <Button type="submit" loading={pending}>
          {words.save}
        </Button>
      </DialogFooter>
    </form>
  );
}
