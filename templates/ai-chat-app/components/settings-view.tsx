"use client";

import {
  Button,
  confirm,
  DialogHost,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SettingsGroup,
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowLabel,
  ShortcutKeys,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  toast,
  useIsomorphicLayoutEffect,
  useTheme,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import { keyList } from "@/content/keys";
import { site } from "@/content/site";
import { isWay, type WayId, ways } from "@/content/ways";
import { allChats, bringSamples, dropAll, useHeads } from "@/lib/chats";
import { mishaps } from "@/lib/pretend/mishaps";
import { saveFile } from "@/lib/save-file";
import { type Settings, set, settings, useSettings } from "@/lib/settings";
import { asData } from "@/lib/take-along";

const sends: { value: Settings["send"]; label: string }[] = [
  { value: "enter", label: "Enter" },
  { value: "mod-enter", label: "Ctrl or ⌘ and Enter" },
];

const voices: { value: Settings["aloud"]; label: string }[] = [
  { value: "short", label: "Short ones" },
  { value: "whole", label: "All of them" },
  { value: "state", label: "A note" },
];

const modes = [
  { value: "system", label: "As the device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

const troubles = [
  { value: "", label: "Nothing" },
  ...Object.entries(mishaps).map(([value, label]) => ({ value, label })),
];

/** Says when a setting counts only until the page is closed. */
function change(next: Partial<Settings>) {
  if (!set(next)) toast("This browser keeps no settings. It counts until you close the page.");
}

interface ChooseProps<Value extends string> {
  items: readonly { value: Value; label: string }[];
  value: Value | undefined;
  onChange: (value: Value) => void;
}

function Choose<Value extends string>({ items, value, onChange }: ChooseProps<Value>) {
  return (
    <SegmentedControl
      size="sm"
      value={value ?? null}
      onValueChange={(next) => next !== null && onChange(next as Value)}
    >
      {items.map((item) => (
        <SegmentedControlItem key={item.value} value={item.value}>
          {item.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

const mostOfManner = 1000;

function Manner({ value }: { value: string }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const isRead = useRef(false);

  // What somebody typed before the page woke up goes below what this browser has kept: they hadn't seen that yet.
  useIsomorphicLayoutEffect(() => {
    if (isRead.current || !field.current) return;
    isRead.current = true;
    const { value: early, defaultValue } = field.current;
    if (early === defaultValue) return;
    const kept = settings().manner;
    change({ manner: (kept ? `${kept}\n${early}` : early).slice(0, mostOfManner) });
  }, []);

  return (
    <Textarea
      ref={field}
      value={value}
      onValueChange={(text) => change({ manner: text })}
      placeholder="I look after the plums. Short sentences, please, and no Latin names."
      maxLength={mostOfManner}
      rows={3}
      // Or a browser puts the old text back after a reload, as if somebody had just typed it.
      autoComplete="off"
    />
  );
}

export function SettingsView() {
  const { way, manner, send, aloud, pretend } = useSettings();
  const { mode, setMode } = useTheme();
  const { heads, keeps } = useHeads();

  async function emptyAll() {
    const isSure = await confirm({
      title: "Delete all conversations and files?",
      description:
        "They are only in this browser, so nobody can bring them back. Save them first if in doubt.",
      action: "Delete all",
      variant: "destructive",
    });
    if (!isSure) return;
    await dropAll();
    toast.success("All conversations and files are deleted");
  }

  return (
    <SettingsList
      variant="separated"
      className="max-w-3xl [&_h2]:font-extrabold [&_h2]:font-heading [&_h2]:text-xl"
    >
      <SettingsGroup title="Answers">
        <SettingsRow>
          <SettingsRowLabel>How to answer</SettingsRowLabel>
          <SettingsRowDescription>
            {ways.find(({ id }) => id === way)?.description}.
          </SettingsRowDescription>
          <SettingsRowControl>
            <Choose<WayId>
              items={ways.map(({ id, name }) => ({ value: id, label: name }))}
              value={way}
              onChange={(next) => isWay(next) && change({ way: next })}
            />
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow>
          <SettingsRowLabel>What it should know about you</SettingsRowLabel>
          <SettingsRowDescription>
            It goes along with every question, and is kept as you type.
            {site.isPretend && " The stand-in takes no notice of it."}
          </SettingsRowDescription>
          <SettingsRowControl side="bottom">
            <Manner value={manner} />
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow>
          <SettingsRowLabel>What a screen reader reads out</SettingsRowLabel>
          <SettingsRowDescription>
            Once an answer is whole, sentence by sentence. Of a long one you may only want a note
            that it is there.
          </SettingsRowDescription>
          <SettingsRowControl>
            <Choose items={voices} value={aloud} onChange={(next) => change({ aloud: next })} />
          </SettingsRowControl>
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title="Writing and reading">
        <SettingsRow>
          <SettingsRowLabel>A question is sent by</SettingsRowLabel>
          <SettingsRowControl>
            <Choose items={sends} value={send} onChange={(next) => change({ send: next })} />
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow>
          <SettingsRowLabel>Light or dark</SettingsRowLabel>
          <SettingsRowControl>
            <Choose items={modes} value={mode} onChange={setMode} />
          </SettingsRowControl>
        </SettingsRow>
      </SettingsGroup>

      <section aria-labelledby="keys" className="mt-2">
        <h2 id="keys">Keys in a conversation</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-[auto_1fr]">
          {keyList.map(({ keys, does }) => (
            <div key={keys} className="contents">
              <dt className="max-sm:mt-1">
                <ShortcutKeys keys={keys} />
              </dt>
              <dd>{does}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Used />

      <SettingsGroup
        title="What this browser keeps"
        description={
          keeps
            ? "Conversations and files are in this browser alone. Clearing its data deletes them."
            : "This browser keeps nothing. All is gone when you close the page."
        }
      >
        <SettingsRow>
          <SettingsRowLabel>Take everything along</SettingsRowLabel>
          <SettingsRowDescription>
            One file with all conversations and files.
          </SettingsRowDescription>
          <SettingsRowControl side="end">
            <Button
              size="sm"
              variant="outline"
              onClick={async () =>
                saveFile(`${site.name}.json`, await asData(), "application/json")
              }
            >
              Save it
            </Button>
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow>
          <SettingsRowLabel>The sample conversations</SettingsRowLabel>
          <SettingsRowDescription>Those that you have deleted come back.</SettingsRowDescription>
          <SettingsRowControl side="end">
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                await bringSamples();
                toast.success("The samples are there");
              }}
            >
              Bring them back
            </Button>
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow>
          <SettingsRowLabel>All conversations and files</SettingsRowLabel>
          <SettingsRowDescription>
            {heads.length} {heads.length === 1 ? "conversation" : "conversations"} at the moment.
          </SettingsRowDescription>
          <SettingsRowControl side="end">
            <Button size="sm" variant="destructive" onClick={() => void emptyAll()}>
              Delete all
            </Button>
          </SettingsRowControl>
        </SettingsRow>
      </SettingsGroup>

      {site.isPretend && (
        <SettingsGroup
          title="Try what can go wrong"
          description="For whoever builds with this template. It goes with the stand-in."
        >
          <SettingsRow>
            <SettingsRowLabel>With the next answers</SettingsRowLabel>
            <SettingsRowDescription>
              It counts until you choose Nothing, or close this tab.
            </SettingsRowDescription>
            <SettingsRowControl>
              <Select
                items={troubles}
                value={pretend}
                onValueChange={(next) => change({ pretend: next ?? "" })}
              >
                <SelectTrigger className="sm:w-72">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {troubles.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingsRowControl>
          </SettingsRow>
        </SettingsGroup>
      )}
      {/* Draws the question whether all is to be deleted. */}
      <DialogHost />
    </SettingsList>
  );
}

interface Sum {
  answers: number;
  read: number;
  written: number;
}

/** What all answers have used, by the way in which they were written. */
function Used() {
  const { heads } = useHeads();
  const [sums, setSums] = useState<Record<WayId, Sum>>();

  // biome-ignore lint/correctness/useExhaustiveDependencies: it is counted anew when a conversation has changed
  useEffect(() => {
    let isLate = false;
    void allChats().then((chats) => {
      const next: Record<WayId, Sum> = {
        quick: { answers: 0, read: 0, written: 0 },
        thorough: { answers: 0, read: 0, written: 0 },
      };
      for (const { sample, entries } of chats) {
        if (sample) continue;
        for (const entry of entries) {
          if (entry.from !== "assistant" || !entry.used) continue;
          const sum = next[entry.way];
          sum.answers++;
          sum.read += entry.used.read;
          sum.written += entry.used.written;
        }
      }
      if (!isLate) setSums(next);
    });
    return () => {
      isLate = true;
    };
  }, [heads]);

  const number = (value: number | undefined) =>
    value === undefined ? "…" : new Intl.NumberFormat(site.locale).format(value);

  return (
    <section aria-labelledby="used">
      <h2 id="used">What was used</h2>
      <p className="mt-1 text-muted-foreground text-sm">
        In your own conversations, without the samples. Counted in words.
      </p>
      <Table size="sm" className="mt-3">
        <TableHeader>
          <TableRow>
            <TableHead>Way</TableHead>
            <TableHead numeric>Answers</TableHead>
            <TableHead numeric>Words read</TableHead>
            <TableHead numeric>Words written</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ways.map(({ id, name }) => (
            <TableRow key={id}>
              <TableHead scope="row">{name}</TableHead>
              <TableCell numeric>{number(sums?.[id].answers)}</TableCell>
              <TableCell numeric>{number(sums?.[id].read)}</TableCell>
              <TableCell numeric>{number(sums?.[id].written)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
