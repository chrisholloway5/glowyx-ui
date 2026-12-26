import { useState } from "react";
import type { SettingsSection, Value, Values } from "./settings-page-data";

/** What a field shows as empty is all the same: no value, no words and a list with nothing in it. */
function plain(value: Value | undefined): Value {
  if (value === undefined || value === "") return null;
  return Array.isArray(value) && value.length === 0 ? null : value;
}

/** Of two lists the order doesn't count: Monday and Friday are Friday and Monday. */
export function alike(one: Value | undefined, other: Value | undefined): boolean {
  const [a, b] = [plain(one), plain(other)];
  if (typeof a === "object" && typeof b === "object" && a && b) {
    return a.length === b.length && a.every((each) => b.includes(each));
  }
  return a === b;
}

/** The names whose values differ. */
export function differing(names: readonly string[], a: Values, b: Values): string[] {
  return names.filter((name) => !alike(a[name], b[name]));
}

const only = (values: Values, isWanted: (name: string, value: Value) => boolean): Values =>
  Object.fromEntries(Object.entries(values).filter(([name, value]) => isWanted(name, value)));

/**
 * What was changed is kept apart from what is saved. So when somebody else saves, what this person hasn't
 * touched is up to date at once, and what both have changed is known. `savedBy` is who has saved `values`.
 */
export function useDraft(
  values: Values,
  sections: readonly SettingsSection[],
  savedBy: { name: string; when: string } | null,
) {
  const names = sections.flatMap(({ settings }) => settings.map(({ name }) => name));
  const [given, setGiven] = useState({ values, savedBy });
  const [saved, setSaved] = useState(values);
  const [changes, setChanges] = useState<Values>({});
  /** What others have saved since the person last saw it. */
  const [meanwhile, setMeanwhile] = useState<readonly string[]>([]);
  /** Who that was, if the page says so. */
  const [by, setBy] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  /** What was saved here, each until the page hands it back: the server may have made something of it. */
  const [awaited, setAwaited] = useState<readonly string[]>([]);

  const now: Values = { ...saved, ...changes };
  const changed = differing(names, now, saved);

  // Not while it saves: until the answer is there, nobody knows whether these are the answer.
  if (values !== given.values && !isSaving) {
    setGiven({ values, savedBy });
    // Against what the page said before, and not against `saved`: a page that says the same once more
    // hasn't heard of the save yet.
    const moved = differing(names, given.values, values);
    if (moved.length > 0) {
      setSaved({ ...saved, ...only(values, (name) => moved.includes(name)) });
      setChanges(only(changes, (name) => changed.includes(name)));
      setAwaited(awaited.filter((name) => !moved.includes(name)));
      const news = moved.filter(
        (name) =>
          // What comes after loading was there all the time.
          name in given.values && !awaited.includes(name) && !alike(saved[name], values[name]),
      );
      if (news.length > 0) {
        setMeanwhile([...new Set([...meanwhile, ...news])]);
        const isKnown =
          savedBy?.name !== given.savedBy?.name || savedBy?.when !== given.savedBy?.when;
        setBy(isKnown ? (savedBy?.name ?? null) : null);
      }
    }
  }

  return {
    now,
    saved,
    changed,
    meanwhile,
    by,
    /** Changed by both, and not to the same. */
    clashes: meanwhile.filter((name) => changed.includes(name)),
    set: (name: string, value: Value) => setChanges((last) => ({ ...last, [name]: value })),
    /** Takes what is saved in place of what was typed. */
    take: (name: string) => {
      setChanges((last) => only(last, (one) => one !== name));
      setMeanwhile((last) => last.filter((one) => one !== name));
    },
    start: () => setIsSaving(true),
    /** Nothing was saved. */
    stop: () => setIsSaving(false),
    /** What was typed while it was being saved stays a change. */
    keep: (sent: Values) => {
      setIsSaving(false);
      setSaved((last) => ({ ...last, ...sent }));
      setChanges((last) => only(last, (name, value) => !(name in sent) || value !== sent[name]));
      setAwaited(Object.keys(sent));
      setMeanwhile((last) => last.filter((name) => !(name in sent)));
    },
    discard: () => {
      setChanges({});
      setMeanwhile([]);
    },
    seen: () => setMeanwhile((last) => last.filter((name) => changed.includes(name))),
  };
}
