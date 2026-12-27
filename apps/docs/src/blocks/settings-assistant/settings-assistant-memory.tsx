"use client";

import {
  Button,
  ConfirmPopover,
  ConfirmPopoverContent,
  ConfirmPopoverTrigger,
  InlineEdit,
  InlineEditActions,
  InlineEditInput,
  InlineEditPreview,
  InlineMessage,
  Link,
  SearchField,
  SettingsList,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowLabel,
  Switch,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Memory, labels as ourLabels } from "./settings-assistant-data";
import { type AssistantActions, inTime, isFocusLost, whyNot } from "./settings-assistant-save";

type Labels = typeof ourLabels;

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

/** Enough of a long text to know it again. */
const short = (text: string) => {
  const cut = text.slice(0, 48);
  return text.length <= 48 ? text : `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 24))}…`;
};

const found = (memories: readonly Memory[], query: string) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return memories.filter(({ text, chat }) => {
    const all = `${text} ${chat?.title ?? ""}`.toLowerCase();
    return words.every((word) => all.includes(word));
  });
};

/** What came of the wish to forget one thing. */
interface Forgetting {
  isPending: boolean;
  /** Why it is still there. */
  message: string | null;
}

interface RowProps {
  memory: Memory;
  day: string;
  change: AssistantActions["change"];
  onChanged: (text: string) => void;
  onForget: () => void;
  forgetting: Forgetting | undefined;
  labels: Labels;
}

/** One thing in full, with the chat it came from. Its text can be put right where it stands. */
function MemoryRow({ memory, day, change, onChanged, onForget, forgetting, labels }: RowProps) {
  const { id, text, chat } = memory;
  const thing = labels.thing(short(text));
  return (
    <li
      data-memory={id}
      className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3"
    >
      <InlineEdit
        // In large text on a phone the button goes below it, or a few letters would stand on each line.
        className="min-w-0 flex-1 basis-44"
        label={thing}
        value={text}
        multiline
        selectOnEdit={false}
        size="sm"
        validate={(next) => (next.trim() ? null : labels.empty)}
        onSave={async (next) => {
          const { signal } = new AbortController();
          const answer = await change(id, next.trim(), { signal });
          if (answer && !answer.ok) throw new Error(whyNot(answer, labels));
          onChanged(next.trim());
        }}
        labels={{
          edit: labels.change,
          save: labels.saveIt,
          cancel: labels.cancel,
          failed: labels.offline,
        }}
      >
        <InlineEditPreview className="wrap-anywhere" />
        <InlineEditInput />
        <InlineEditActions />
      </InlineEdit>
      <Button
        variant="outline"
        size="sm"
        loading={forgetting?.isPending ?? false}
        aria-label={labels.forgetIt(thing)}
        onClick={onForget}
        className={breaks}
      >
        {labels.forget}
      </Button>
      <p
        className="wrap-anywhere min-w-0 basis-full text-muted-foreground text-xs/5"
        suppressHydrationWarning
      >
        {chat ? (
          <>
            {labels.from} <Link href={chat.href}>{chat.title}</Link>
          </>
        ) : (
          labels.chatGone
        )}
        {labels.on(day)}
      </p>
      <InlineMessage
        size="sm"
        tone="error"
        toneLabel={labels.error}
        live="polite"
        className="not-empty:basis-full"
      >
        {forgetting?.message}
      </InlineMessage>
    </li>
  );
}

interface MemoryPanelProps {
  memories: readonly Memory[];
  remembers: boolean;
  onRemembers: (remembers: boolean) => void;
  /** The assistant is off: nothing new comes, and what is there can still be read and forgotten. */
  isOff: boolean;
  /** What came of the switch. */
  news: ReactNode;
  actions: Pick<AssistantActions, "forget" | "forgetAll" | "change">;
  isSample: boolean;
  labels: Labels;
  Heading: "h2";
  locale: string;
  timeZone: string | undefined;
}

/** So many show before the button for the rest, and from more than these on there is a search. */
const shown = 6;

/** Everything it remembers, so that nobody has to wonder how it knows. */
export function MemoryPanel({
  memories,
  remembers,
  onRemembers,
  isOff,
  news,
  actions,
  isSample,
  labels,
  Heading,
  locale,
  timeZone,
}: MemoryPanelProps) {
  // What was changed or forgotten here counts, also before the page hears of it.
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [changed, setChanged] = useState<ReadonlyMap<string, { of: string; is: string }>>(
    new Map(),
  );
  const all = memories
    .filter(({ id }) => !gone.has(id))
    .map((memory) => {
      const change = changed.get(memory.id);
      return change?.of === memory.text ? { ...memory, text: change.is } : memory;
    });
  const [query, setQuery] = useState("");
  const [isWhole, setIsWhole] = useState(false);
  const hasSearch = memories.length > shown + 1;
  const isSearching = hasSearch && query.trim() !== "";
  const matching = isSearching ? found(all, query) : all;
  const [forgets, setForgets] = useState<Readonly<Record<string, Forgetting>>>({});
  // One row less is no reason for a button.
  const isCut = !isWhole && !isSearching && all.length > shown + 1;
  // One that is being forgotten stays in sight whatever is looked for, or nobody would hear that it wasn't.
  const isAsked = ({ id }: Memory) => Boolean(forgets[id]?.isPending || forgets[id]?.message);
  const inSight = new Set(isCut ? matching.slice(0, shown) : matching);
  const rows = all.filter((one) => inSight.has(one) || isAsked(one));
  const latest = useRef({ rows, gone });
  useEffect(() => {
    latest.current = { rows, gone };
  });

  const [said, setSaid] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);
  /** The row whose button takes the focus once the page has changed, or the title if there is none. */
  const [next, setNext] = useState<{ id: string | undefined }>();
  useEffect(() => {
    // Somebody may be at another button by the time the answer is there, and press Enter just then.
    if (!next || !isFocusLost()) return;
    const items = [...(list.current?.querySelectorAll<HTMLElement>("[data-memory]") ?? [])];
    const row = items.find(({ dataset }) => dataset.memory === next.id);
    const buttons = row?.querySelectorAll("button");
    (buttons?.[buttons.length - 1] ?? title.current)?.focus();
  }, [next]);

  const forget = async (id: string) => {
    if (forgets[id]?.isPending) return;
    const tell = (now: Forgetting) => setForgets((last) => ({ ...last, [id]: now }));
    tell({ isPending: true, message: null });
    const answer = await inTime((options) => actions.forget(id, options));
    const isRefused = answer && !answer.ok;
    tell({
      isPending: false,
      message: isRefused && !answer.canceled ? whyNot(answer, labels) : null,
    });
    if (isRefused) return;
    const { rows: now } = latest.current;
    const at = now.findIndex((one) => one.id === id);
    setNext({ id: (now[at + 1] ?? now[at - 1])?.id });
    setGone((last) => new Set([...last, id]));
    setSaid(isSample ? labels.sample : labels.forgotten);
  };

  const day = (at: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone }).format(new Date(at));

  return (
    <SettingsPanel id="memory">
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />} ref={title} tabIndex={-1}>
          {labels.memory}
        </SettingsPanelTitle>
        <SettingsPanelDescription>{labels.memoryText}</SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <SettingsList variant="plain">
          <SettingsRow name="remembers">
            <SettingsRowLabel>{labels.remembers}</SettingsRowLabel>
            <SettingsRowDescription>
              {isOff
                ? labels.remembersLocked
                : remembers
                  ? labels.remembersOn
                  : labels.remembersOff}
            </SettingsRowDescription>
            <SettingsRowControl>
              <Switch
                checked={remembers && !isOff}
                readOnly={isOff}
                onCheckedChange={onRemembers}
              />
            </SettingsRowControl>
          </SettingsRow>
        </SettingsList>
        {news}
        {hasSearch && all.length > 0 && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <SearchField
              size="sm"
              aria-label={labels.search}
              placeholder={labels.search}
              clearLabel={labels.clear}
              resultText={isSearching ? labels.found(matching.length) : ""}
              value={query}
              onValueChange={setQuery}
              className="max-w-xs"
            />
            {isSearching && (
              <span className="text-muted-foreground text-sm">{labels.found(matching.length)}</span>
            )}
          </div>
        )}
        {all.length > 0 ? (
          <ul
            ref={list}
            aria-label={labels.list}
            className="flex min-w-0 flex-col divide-y divide-border border-border border-y"
          >
            {rows.map((memory) => (
              <MemoryRow
                key={memory.id}
                memory={memory}
                day={day(memory.at)}
                change={actions.change}
                forgetting={forgets[memory.id]}
                labels={labels}
                onChanged={(is) => {
                  // The answer may come after that to "Forget".
                  if (latest.current.gone.has(memory.id)) return;
                  const of = memories.find(({ id }) => id === memory.id)?.text ?? memory.text;
                  setChanged((last) => new Map([...last, [memory.id, { of, is }]]));
                  setSaid(isSample ? labels.sample : labels.changedIt);
                }}
                onForget={() => void forget(memory.id)}
              />
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">{labels.nothing}</p>
        )}
        {isCut && rows.length < all.length && (
          <Button
            variant="outline"
            size="sm"
            className={`${breaks} self-start`}
            onClick={() => {
              setNext({ id: all.find((one) => !rows.includes(one))?.id });
              setIsWhole(true);
            }}
          >
            {labels.showAll(all.length)}
          </Button>
        )}
        <InlineMessage size="md" tone={isSample ? "info" : "success"} live="polite">
          {said}
        </InlineMessage>
      </SettingsPanelBody>
      {all.length > 0 && (
        <SettingsPanelFooter>
          <ConfirmPopover
            onConfirm={async () => {
              setSaid("");
              const { signal } = new AbortController();
              const answer = await actions.forgetAll({ signal });
              if (answer && !answer.ok) {
                if (answer.canceled) return;
                throw new Error(whyNot(answer, labels));
              }
              setGone((last) => new Set([...last, ...all.map(({ id }) => id)]));
              setNext({ id: undefined });
              setSaid(isSample ? labels.sample : labels.forgotAll);
            }}
            returnFocus={() => title.current}
          >
            <ConfirmPopoverTrigger
              render={<Button variant="outline" size="sm" className={breaks} />}
            >
              {labels.forgetAll(all.length)}
            </ConfirmPopoverTrigger>
            <ConfirmPopoverContent
              variant="destructive"
              title={labels.askAll(all.length)}
              description={labels.askAllText}
              action={labels.forgetAll(all.length)}
              cancel={labels.cancel}
              labels={{ failed: labels.offline, retry: labels.retry }}
            />
          </ConfirmPopover>
        </SettingsPanelFooter>
      )}
    </SettingsPanel>
  );
}
