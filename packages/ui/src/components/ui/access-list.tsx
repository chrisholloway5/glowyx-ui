"use client";

import { cn } from "cn";
import { UsersIcon, XIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  memo,
  type RefObject,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type AccessEntry,
  type AccessListLabels,
  type AccessRight,
  accessDay,
  accessInitials,
  accessListLabels,
  isLastOwner,
  isStillAsked,
} from "../../lib/access-list-rules.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { ConfirmDialog } from "./confirm.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";

type Size = "sm" | "md" | "lg";
const sizes = { sm: "text-[0.8125rem]/5", md: "text-sm", lg: "text-base" };

/** The select of a right, also of the pieces that add to the list. `name` is what a screen reader calls it. */
export function AccessRightSelect({
  name,
  value,
  rights,
  size,
  onChange,
  none,
  only,
  container,
}: {
  name: string;
  value: string;
  rights: readonly AccessRight[];
  size: Size;
  onChange: (right: string) => void;
  /** A first choice that stands for no right, with the value "". */
  none?: string | undefined;
  /** The one right that can still be chosen. */
  only?: string | undefined;
  /** Where the list is drawn. Default the page. */
  container?: RefObject<HTMLElement | null> | undefined;
}) {
  const items = [
    ...(none === undefined ? [] : [{ value: "", label: none, hint: undefined }]),
    ...rights.map(({ id, label, hint }) => ({ value: id, label, hint })),
  ];
  return (
    <Select items={items} value={value} onValueChange={(next) => onChange(next as string)}>
      <SelectTrigger size={size} aria-label={name} className="w-auto min-w-0 max-w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent container={container}>
        {items.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            disabled={only !== undefined && item.value !== only}
          >
            <span data-slot="access-list-choice" className="flex flex-col">
              {item.label}
              {item.hint !== undefined && (
                <span data-slot="access-list-hint" className="text-muted-foreground text-xs">
                  {item.hint}
                </span>
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface RowProps {
  entry: AccessEntry;
  right: string;
  rights: readonly AccessRight[];
  words: AccessListLabels;
  size: Size;
  locale: Intl.LocalesArgument;
  isSelf: boolean;
  isLast: boolean;
  isFixed: boolean;
  isBusy: boolean;
  failure: { text: string; was: string } | undefined;
  owner: string | undefined;
  canChange: boolean;
  canRemove: boolean;
  held: RefObject<string | null>;
  /** A right for an entry, or `null` to remove it. */
  onPick: (id: string, right: string | null) => void;
}

const Row = memo(function AccessListRow({
  entry,
  right,
  rights,
  words,
  size,
  locale,
  isSelf,
  isLast,
  isFixed,
  isBusy,
  failure,
  owner,
  canChange,
  canRemove,
  held,
  onPick,
}: RowProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const label = rights.find((each) => each.id === right)?.label ?? right;
  const { inherited } = entry;
  return (
    <li
      data-slot="access-list-entry"
      data-entry={entry.id}
      data-kind={entry.kind}
      data-pending={entry.pending ? "" : undefined}
      aria-busy={isBusy || undefined}
      // Which row had the focus, for when it goes.
      onFocus={() => {
        held.current = entry.id;
      }}
      className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-2"
    >
      <Avatar size="sm" aria-hidden="true">
        {entry.src && <AvatarImage src={entry.src} alt="" />}
        <AvatarFallback>
          {entry.kind === "group" ? (
            <UsersIcon data-slot="access-list-icon" className="size-4" />
          ) : (
            accessInitials(entry.name)
          )}
        </AvatarFallback>
      </Avatar>
      <div data-slot="access-list-who" className="min-w-40 flex-1">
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
        <p
          data-slot="access-list-detail"
          className="text-muted-foreground"
          suppressHydrationWarning
        >
          {entry.detail && <bdi data-slot="access-list-text">{entry.detail}</bdi>}
          {entry.detail && entry.until ? ", " : null}
          {entry.until && words.until(accessDay(entry.until, locale))}
        </p>
      </div>
      <div data-slot="access-list-right" className="flex items-center justify-end gap-1">
        {inherited || isFixed ? (
          <span data-slot="access-list-fixed" className="text-end">
            {label}
            {inherited && (
              <span data-slot="access-list-from" className="block text-muted-foreground text-xs">
                {words.from}{" "}
                {inherited.href ? (
                  <a
                    data-slot="access-list-link"
                    href={inherited.href}
                    className="inline-block min-h-6 rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                  >
                    <bdi>{inherited.from}</bdi>
                  </a>
                ) : (
                  <bdi data-slot="access-list-text">{inherited.from}</bdi>
                )}
              </span>
            )}
          </span>
        ) : (
          <>
            {canChange ? (
              <div ref={box} data-slot="access-list-select">
                <AccessRightSelect
                  name={words.rightOf(entry.name)}
                  value={right}
                  rights={rights}
                  size={size}
                  container={box}
                  only={isLast ? owner : undefined}
                  onChange={(next) => onPick(entry.id, next)}
                />
              </div>
            ) : (
              <span data-slot="access-list-fixed">{label}</span>
            )}
            {canRemove && (
              <Button
                variant="ghost"
                size={size === "lg" ? "icon" : "icon-sm"}
                aria-label={words.remove(entry.name)}
                aria-describedby={isLast ? `${id}last` : undefined}
                disabled={isLast}
                focusableWhenDisabled
                onClick={() => onPick(entry.id, null)}
              >
                <XIcon data-slot="access-list-icon" aria-hidden="true" />
              </Button>
            )}
          </>
        )}
      </div>
      {isLast && !isFixed && (canChange || canRemove) && (
        <p
          id={`${id}last`}
          data-slot="access-list-last"
          className="basis-full text-muted-foreground text-xs"
        >
          {words.lastOwner}
        </p>
      )}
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
  size?: Size | undefined;
  /** The language of days. Default the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<AccessListLabels> | undefined;
}

export type AccessListProps = Omit<PartProps<"div">, keyof AccessListOwnProps | "children"> &
  AccessListOwnProps;

/** What was chosen and hasn't come back from the app yet. */
interface Choice {
  right: string;
  /** The right of the entry when it was chosen. Another one means that the app has moved on. */
  was: string;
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
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const locale = useFormatLocale(givenLocale);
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
  } | null>(null);
  const [asking, setAsking] = useState(false);
  const turns = useRef<Record<string, number>>({});
  /** The entry that has the focus, also in a list that one of its controls has opened. */
  const held = useRef<string | null>(null);
  /** The ids that stood near an entry that went with the focus, the next one first. */
  const near = useRef<string[] | null>(null);
  const last = useRef<readonly AccessEntry[]>([]);

  const rightOf = (entry: AccessEntry) => {
    const choice = choices[entry.id];
    return choice && choice.was === entry.right ? choice.right : entry.right;
  };
  const shown = entries.map((entry) => ({ ...entry, right: rightOf(entry) }));
  // A question about what somebody else has changed meanwhile is taken back.
  const stale = readOnly || !isStillAsked(shown, question, owner);
  if (asking && stale) setAsking(false);

  const run = async (id: string, right: string | null) => {
    const entry = entries.find((each) => each.id === id);
    if (!entry) return;
    const turn = (turns.current[id] ?? 0) + 1;
    turns.current[id] = turn;
    setFailures(({ [id]: _, ...rest }) => rest);
    const choice = { right: right ?? rightOf(entry), was: entry.right, turn, busy: true };
    setChoices((all) => ({ ...all, [id]: choice }));
    try {
      await (right === null ? onRemove?.(id) : onRightChange?.(id, right));
      if (turns.current[id] !== turn) return;
      setChoices((all) => ({ ...all, [id]: { ...choice, busy: false } }));
      // Nothing is said of a right that somebody else has changed meanwhile.
      const now = last.current.find((each) => each.id === id);
      if (right !== null && now?.right !== choice.was && now?.right !== right) return;
      announce(
        right === null
          ? words.removed(entry.name)
          : words.changed(entry.name, rights.find((each) => each.id === right)?.label ?? right),
      );
    } catch (error) {
      // An answer to what has been chosen anew since says nothing.
      if (turns.current[id] !== turn) return;
      setChoices(({ [id]: _, ...rest }) => rest);
      const text = (error instanceof Error && error.message) || words.failed;
      setFailures((all) => ({ ...all, [id]: { text, was: entry.right } }));
    }
  };

  const pick = useStableCallback((id: string, right: string | null) => {
    const entry = shown.find((each) => each.id === id);
    if (!entry || entry.right === right) return;
    if (id === self) {
      setQuestion({ id, right, was: entry.right });
      setAsking(true);
    } else run(id, right);
  });

  /** Where the focus goes after the row that had it: a row near by, else the field that adds. */
  const nextAfter = (list: readonly string[]) => {
    const box = root.current as HTMLDivElement;
    const rows = [...box.querySelectorAll<HTMLElement>("[data-entry]")];
    const next = list
      .map((id) => rows.find((row) => row.dataset.entry === id))
      .map((row) => row?.querySelector<HTMLElement>("[role=combobox]"))
      .find(Boolean);
    const add = box.parentElement?.querySelector<HTMLElement>(
      "[data-slot=access-list-add] :is(input, [role=combobox])",
    );
    return next ?? add ?? box;
  };
  useIsomorphicLayoutEffect(() => {
    const before = last.current.map((entry) => entry.id);
    last.current = entries;
    const at = before.indexOf(held.current ?? "");
    if (at < 0 || entries.some((entry) => entry.id === held.current)) return;
    held.current = null;
    near.current = [...before.slice(at + 1), ...before.slice(0, at).reverse()];
  });
  // Rows, and the controls of a row, can go by what somebody else does.
  const controls = [!readOnly && !!onRightChange, !readOnly && !!onRemove];
  const drawn = entries.map((entry) => `${entry.id} ${!entry.inherited}`);
  useFocusHandover(root, `${controls} ${drawn}`, () => {
    const list = near.current;
    near.current = null;
    return list ? nextAfter(list) : root.current;
  });

  return usePart(
    "div",
    "access-list",
    cn(
      "w-full min-w-0 rounded-sm text-foreground wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      sizes[size],
    ),
    {
      className,
      tabIndex: -1,
      ...props,
      children: (
        <>
          <ul
            data-slot="access-list-list"
            // Safari takes a list without the browser's own numbers for no list.
            // biome-ignore lint/a11y/noRedundantRoles: see above
            role="list"
            aria-label={words.list}
            className="flex list-none flex-col"
          >
            {shown.map((entry) => (
              <Row
                key={entry.id}
                entry={entries.find((each) => each.id === entry.id) as AccessEntry}
                right={entry.right}
                rights={rights}
                words={words}
                size={size}
                locale={locale}
                isSelf={entry.id === self}
                isLast={isLastOwner(shown, entry.id, owner)}
                isFixed={readOnly}
                isBusy={choices[entry.id]?.busy ?? false}
                failure={failures[entry.id]}
                owner={owner}
                canChange={onRightChange !== undefined}
                canRemove={onRemove !== undefined}
                held={held}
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
            title={words.ownTitle}
            description={words.ownText}
            action={words.ownAction}
            // The question may close after the row has gone, and would hand the focus to nothing.
            finalFocus={() => {
              const list = near.current;
              near.current = null;
              if (list) return nextAfter(list);
              // What opened it may be gone, when somebody else has decided.
              return stale && question ? nextAfter([question.id]) : true;
            }}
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
