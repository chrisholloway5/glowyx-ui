"use client";

import {
  ActivityFeed,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { Suspense, useState } from "react";
import { pages } from "@/content/site";
import { getChanges } from "@/lib/server";
import { useAnswer } from "@/lib/use-answer";
import { useMe } from "@/lib/use-me";
import { useSearchText } from "@/lib/use-search-text";
import { entryOf } from "./change-entry";
import { Failure } from "./failure";
import { numberText } from "./money";
import { gutter, PageTop } from "./page-top";

export function Changes() {
  return (
    <Suspense fallback={<ChangesOf who="" setWho={() => {}} />}>
      <ChangesHere />
    </Suspense>
  );
}

function ChangesHere() {
  const [search, setSearch] = useSearchText();
  const who = new URLSearchParams(search).get("who") ?? "";
  return (
    <ChangesOf
      who={who}
      setWho={(name) => setSearch(name ? new URLSearchParams({ who: name }).toString() : "")}
    />
  );
}

const AT_ONCE = 30;

function ChangesOf({ who, setWho }: { who: string; setWho: (name: string) => void }) {
  const me = useMe();
  const answer = useAnswer("changes", getChanges);
  const [count, setCount] = useState(AT_ONCE);
  const { data } = answer;
  const names = [...new Set(data?.map(({ by }) => by))].sort();
  const people = [
    { value: "", label: "By everybody" },
    ...(who && !names.includes(who) ? [who, ...names] : names).map((name) => ({
      value: name,
      label: `By ${name}`,
    })),
  ];
  const all = data?.filter(({ by }) => !who || by === who);
  const here = all?.filter(({ canUndo }) => canUndo).length ?? 0;
  return (
    <>
      <PageTop
        title={pages.changes.title}
        about={
          !data
            ? "\u00a0"
            : here > 0
              ? `${numberText(here)} can still be taken back`
              : "What was changed here can be taken back here"
        }
      />
      {answer.status === "error" ? (
        <Failure of={answer} />
      ) : (
        <div className={`${gutter} max-w-3xl py-4`}>
          <Select items={people} value={who} onValueChange={(name) => setWho(name ?? "")}>
            <SelectTrigger size="sm" aria-label="Whose changes" className="mb-4 w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {people.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ActivityFeed
            label="Changes"
            size="sm"
            headingLevel={2}
            loading={!data}
            items={(all ?? [])
              .slice(0, count)
              .map((change) => entryOf(change, { mayUndo: me.may("orders:change") }))}
            empty="Nothing has been changed yet."
          />
          {all && all.length > count && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setCount((last) => last + AT_ONCE)}
            >
              Show earlier ones
            </Button>
          )}
        </div>
      )}
    </>
  );
}
