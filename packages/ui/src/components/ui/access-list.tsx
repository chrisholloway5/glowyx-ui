"use client";

import { cn } from "cn";
import { UsersIcon, XIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, memo, useId, useMemo, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type AccessDays, accessDay } from "../../lib/access-day.js";
import { AccessRightFixed, AccessRightSelect } from "../../lib/access-list-parts.js";
import {
  type AccessEntry,
  type AccessListLabels,
  type AccessRight,
  type AccessSize,
  accessListLabels,
  accessSizes,
  focusAfter,
  isLastOwner,
  isPromise,
  isStillAsked,
  neighbours,
  type ShownEntry,
  without,
} from "../../lib/access-list-rules.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { refusalText } from "../../lib/refusal-text.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { ConfirmDialog } from "./confirm.js";
import { Spinner } from "./spinner.js";

interface RowProps {
  entry: AccessEntry;
  right: string;
  rights: readonly AccessRight[];
  words: AccessListLabels;
  size: AccessSize;
  days: AccessDays;
  isSelf: boolean;
  isLast: boolean;
  isBusy: boolean;
  isLeaving: boolean;
  failure: { text: string; was: string } | undefined;
  owner: string | undefined;
  canChange: boolean;
  canRemove: boolean;
  /** Which row has the focus, also in the list that its select has opened. */
  onHold: (id: string | null) => void;
  /** A right for an entry, or `null` to remove it. */
  onPick: (id: string, right: string | null) => void;
}

const Row = memo(function AccessListRow({
  entry,
  right,
  rights,
  words,
  size,
  days,
  isSelf,
  isLast,
  isBusy,
  isLeaving,
  failure,
  owner,
  canChange,
  canRemove,
  onHold,
  onPick,
}: RowProps) {
  const id = useId();
  const label = rights.find((each) => each.id === right)?.label ?? right;
  const { inherited } = entry;
  const hasDetail = Boolean(entry.detail || entry.until);
  const saysLast = isLast && !inherited && (canChange || canRemove);
  // Two people may have one name: what stands below it tells them apart.
  const about =
    [hasDetail && `${id}detail`, saysLast && `${id}last`].filter(Boolean).join(" ") || undefined;
  return (
    <li
      data-slot="access-list-entry"
      data-entry={entry.id}
      data-kind={entry.kind}
      data-pending={entry.pending ? "" : undefined}
      aria-busy={isBusy || undefined}
      onFocus={() => onHold(entry.id)}
      onBlur={({ target }) => {
        // Not when the whole window loses it: then it comes back.
        if (target.ownerDocument.activeElement !== target) onHold(null);
      }}
      className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-2"
    >
      <Avatar size="sm" aria-hidden="true">
        {entry.src && <AvatarImage src={entry.src} alt="" />}
        <AvatarFallback>
          {entry.kind === "group" ? (
            <UsersIcon data-slot="access-list-icon" className="size-4" />
          ) : (
            initialsOf(entry.name)
          )}
        </AvatarFallback>
      </Avatar>
      <div data-slot="access-list-who" className="min-w-[min(10rem,100%)] flex-1">
        <p data-slot="access-list-line" className="flex flex-wrap items-center gap-x-2">
          <bdi data-slot="access-list-name" className="font-medium">
            {entry.name}
          </bdi>
          {isSelf && (
            <span data-slot="access-list-you" className="text-muted-foreground">
              {words.you}
            </span>
          )}
          {entry.kind !== "person" && (
            <Badge variant="outline">{entry.kind === "guest" ? words.guest : words.group}</Badge>
          )}
          {entry.pending && <Badge variant="secondary">{words.pending}</Badge>}
        </p>
        {hasDetail && (
          <p
            id={`${id}detail`}
            data-slot="access-list-detail"
            className="text-muted-foreground"
            suppressHydrationWarning
          >
            {entry.detail && <bdi data-slot="access-list-text">{entry.detail}</bdi>}
            {entry.detail && entry.until ? ", " : null}
            {entry.until && accessDay(entry.until, days, words)}
          </p>
        )}
        {saysLast && (
          <p id={`${id}last`} data-slot="access-list-last" className="text-muted-foreground">
            {words.lastOwner}
          </p>
        )}
      </div>
      <div
        data-slot="access-list-right"
        className="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-1"
      >
        {isBusy && <Spinner label={words.saving} className="me-1 text-muted-foreground" />}
        {canChange && !inherited ? (
          <AccessRightSelect
            name={words.rightOf(entry.name)}
            describedBy={about}
            value={right}
            rights={rights}
            size={size}
            only={isLast ? owner : undefined}
            disabled={isLeaving}
            onChange={(next) => onPick(entry.id, next)}
          />
        ) : (
          <AccessRightFixed label={label} inherited={inherited} words={words} />
        )}
        {canRemove && !inherited && (
          <Button
            variant="ghost"
            size={size === "lg" ? "icon" : "icon-sm"}
            aria-label={words.remove(entry.name)}
            aria-describedby={about}
            disabled={isLast || isLeaving}
            focusableWhenDisabled
            // The second half of a double press, or a held key, is meant for the row before.
            onClick={(event) => event.detail < 2 && onPick(entry.id, null)}
            onKeyDown={(event) => event.repeat && event.preventDefault()}
          >
            <XIcon data-slot="access-list-icon" aria-hidden="true" />
          </Button>
        )}
      </div>
      {failure?.was === entry.right && (
        <p data-slot="access-list-failed" role="alert" className="basis-full text-destructive">
          {failure.text}
        </p>
      )}
    </li>
  );
});

export interface AccessListOwnProps {
  /** Who has access. Default none. */
  entries?: readonly AccessEntry[] | undefined;
  /** What can be given. Default none. */
  rights?: readonly AccessRight[] | undefined;
  /** Runs when a right is chosen. A promise keeps the row waiting; a refusal brings the old right back. */
  onRightChange?: ((id: string, right: string) => unknown) | undefined;
  /** Removes an entry. It shows the button. Default none. */
  onRemove?: ((id: string) => unknown) | undefined;
  /** The id of the right that owns. The last person with it can't lose it. Default none. */
  owner?: string | undefined;
  /** The id of the entry of whoever looks. Changing it asks first. Default none. */
  self?: string | undefined;
  /** Text in place of the selects. Default `false`. */
  readOnly?: boolean | undefined;
  /** Default `"md"`. */
  size?: AccessSize | undefined;
  /** The language of days. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose day it is. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server, for what has ended. Default none. */
  now?: InstantLike | undefined;
  /** The words, for another language. */
  labels?: Partial<AccessListLabels> | undefined;
}

export type AccessListProps = Omit<PartProps<"div">, keyof AccessListOwnProps | "children"> &
  AccessListOwnProps;

/** What was chosen, while the app hasn't given the entry anew. */
interface Choice {
  right: string;
  leaving: boolean;
  /** The entry as it was. Another right in it means that the app has moved on. */
  was: AccessEntry;
  turn: number;
  busy: boolean;
}

/** Who may see or change something: people and groups, with their rights. */
export const AccessList = forwardRef<HTMLDivElement, AccessListProps>(function AccessList(
  {
    entries = [],
    rights = [],
    onRightChange,
    onRemove,
    owner,
    self,
    readOnly = false,
    size = "md",
    locale: givenLocale,
    timeZone: givenZone,
    now: givenNow,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const settings = { locale: givenLocale, timeZone: givenZone, now: givenNow };
  const { locale, timeZone, now } = useDateSettings(settings);
  const today = useToday({ timeZone, now });
  const days = useMemo(() => ({ locale, timeZone, today }), [locale, timeZone, today]);
  const words = useMemo(() => ({ ...accessListLabels, ...labels }), [labels]);
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const { announce, region } = useAnnounce();
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [failures, setFailures] = useState<Record<string, { text: string; was: string }>>({});
  const [question, setQuestion] = useState<{
    id: string;
    right: string | null;
    was: string;
    near: string[];
  } | null>(null);
  const [asking, setAsking] = useState(false);
  const turns = useRef<Record<string, number>>({});
  /** What was asked for and isn't said yet: it is said once it is so. */
  const unsaid = useRef(new Map<string, { right: string | null; name: string }>());
  const held = useRef<string | null>(null);
  const last = useRef<readonly AccessEntry[]>([]);

  const shown: ShownEntry[] = entries.map((entry) => {
    const choice = choices[entry.id];
    // While it is on its way the old right may come again. After that the app knows better.
    const counts =
      choice && (choice.busy ? choice.was.right === entry.right : choice.was === entry);
    if (!counts) return entry;
    return { ...entry, right: choice.right, leaving: choice.leaving, waiting: choice.busy };
  });
  // A question about what somebody else has changed meanwhile is taken back.
  const stale = readOnly || !isStillAsked(shown, question, owner);
  if (asking && stale) setAsking(false);

  const run = async (id: string, right: string | null) => {
    const was = entries.find((each) => each.id === id);
    const now = shown.find((each) => each.id === id);
    if (!was || !now) return;
    const turn = (turns.current[id] ?? 0) + 1;
    turns.current[id] = turn;
    unsaid.current.set(id, { right, name: was.name });
    setFailures((all) => without(all, id));
    try {
      const answer = right === null ? onRemove?.(id) : onRightChange?.(id, right);
      // Without a promise nobody knows whether the app has taken it: its entries say so.
      if (!isPromise(answer)) {
        setChoices((all) => without(all, id));
        return;
      }
      const choice = { right: right ?? now.right, leaving: right === null, was, turn };
      setChoices((all) => ({ ...all, [id]: { ...choice, busy: true } }));
      await answer;
      if (turns.current[id] !== turn) return;
      setChoices((all) => ({ ...all, [id]: { ...choice, busy: false } }));
    } catch (error) {
      // An answer to what has been chosen anew since says nothing.
      if (turns.current[id] !== turn) return;
      unsaid.current.delete(id);
      setChoices((all) => without(all, id));
      const failure = { text: refusalText(error, words.failed), was: was.right };
      setFailures((all) => ({ ...all, [id]: failure }));
    }
  };

  const pick = useStableCallback((id: string, right: string | null) => {
    const entry = shown.find((each) => each.id === id);
    if (!entry || entry.right === right || entry.leaving) return;
    if (id === self) {
      const near = neighbours(
        entries.map((each) => each.id),
        id,
      );
      setQuestion({ id, right, was: entry.right, near });
      setAsking(true);
    } else run(id, right);
  });
  const hold = useStableCallback((id: string | null) => {
    held.current = id;
  });

  useIsomorphicLayoutEffect(() => {
    const before = last.current.map((entry) => entry.id);
    last.current = entries;
    const has = (id: string) => entries.some((entry) => entry.id === id);

    for (const [id, { right, name }] of unsaid.current) {
      const entry = shown.find((each) => each.id === id);
      if (choices[id]?.busy) continue;
      if (right === null ? !entry || entry.leaving : entry?.right === right) {
        const label = rights.find((each) => each.id === right)?.label ?? right;
        announce(label === null ? words.removed(name) : words.changed(name, label));
      } else if (entry) continue;
      unsaid.current.delete(id);
    }

    // The row that had the focus has gone, and its select with it, whose list isn't in here.
    if (held.current === null || has(held.current)) return;
    const near = neighbours(before, held.current);
    held.current = null;
    const element = root.current as HTMLDivElement;
    const { activeElement, body } = element.ownerDocument;
    if (!activeElement || activeElement === body) focusAfter(element, near).focus();
  });
  // The controls of a row, too, can go by what somebody else does.
  const canChange = !readOnly && onRightChange !== undefined;
  const canRemove = !readOnly && onRemove !== undefined;
  const fixed = entries.filter((entry) => entry.inherited).map((entry) => entry.id);
  useFocusHandover(root, `${canChange} ${canRemove} ${fixed}`, () =>
    root.current?.querySelector<HTMLElement>("[data-slot=access-list-list]"),
  );

  return usePart(
    "div",
    "access-list",
    cn("w-full min-w-0 text-foreground wrap-anywhere", accessSizes[size]),
    {
      className,
      ...props,
      children: (
        <>
          <ul
            data-slot="access-list-list"
            // Safari takes a list without the browser's own numbers for no list.
            // biome-ignore lint/a11y/noRedundantRoles: see above
            role="list"
            aria-label={words.list}
            tabIndex={-1}
            className="flex list-none flex-col rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
          >
            {shown.map((entry, at) => (
              <Row
                key={entry.id}
                entry={entries[at] as AccessEntry}
                right={entry.right}
                rights={rights}
                words={words}
                size={size}
                days={days}
                isSelf={entry.id === self}
                isLast={isLastOwner(shown, entry.id, owner)}
                isBusy={choices[entry.id]?.busy ?? false}
                isLeaving={entry.leaving ?? false}
                failure={failures[entry.id]}
                owner={owner}
                canChange={canChange}
                canRemove={canRemove}
                onHold={hold}
                onPick={pick}
              />
            ))}
          </ul>
          {shown.length === 0 && (
            <p data-slot="access-list-empty" className="text-muted-foreground">
              {words.empty}
            </p>
          )}
          <ConfirmDialog
            open={asking}
            onOpenChange={setAsking}
            variant="destructive"
            title={question?.right === null ? words.leaveTitle : words.ownTitle}
            description={words.ownText}
            action={question?.right === null ? words.leaveAction : words.ownAction}
            cancel={words.ownCancel}
            // What opened it may be gone, by the answer or by somebody else.
            finalFocus={() =>
              stale && question
                ? focusAfter(root.current as HTMLDivElement, [question.id, ...question.near])
                : true
            }
            onConfirm={() => {
              if (question) run(question.id, question.right);
            }}
          />
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});
