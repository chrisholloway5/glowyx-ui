import { useState } from "react";
import type { SettingsSection, Value, Values } from "./settings-page-data";

/** Of two lists the order doesn't count: Monday and Friday are Friday and Monday. */
export function alike(a: Value | undefined, b: Value | undefined): boolean {
  if (typeof a === "object" && typeof b === "object" && a && b) {
    return a.length === b.length && a.every((one) => b.includes(one));
  }
  return (a ?? null) === (b ?? null);
}

/** The names whose values differ. */
export function differing(names: readonly string[], a: Values, b: Values): string[] {
  return names.filter((name) => !alike(a[name], b[name]));
}

/**
 * What was changed is kept apart from what is saved. So when somebody else saves, what this person hasn't
 * touched is up to date at once, and what both have changed is known.
 */
export function useDraft(values: Values, sections: readonly SettingsSection[]) {
  const names = sections.flatMap(({ settings }) => settings.map(({ name }) => name));
  const [given, setGiven] = useState(values);
  const [saved, setSaved] = useState(values);
  const [changes, setChanges] = useState<Values>({});
  /** What others have saved since the person last saw it. */
  const [meanwhile, setMeanwhile] = useState<readonly string[]>([]);

  if (values !== given) {
    setGiven(values);
    setSaved(values);
    // After a save of one's own the same values come back, and that is no news.
    const news = differing(names, saved, values);
    if (news.length > 0) setMeanwhile((last) => [...new Set([...last, ...news])]);
  }

  const now: Values = { ...saved, ...changes };
  const changed = differing(names, now, saved);

  return {
    now,
    saved,
    changed,
    meanwhile,
    /** Changed by both, and not to the same. */
    clashes: meanwhile.filter((name) => changed.includes(name)),
    set: (name: string, value: Value) => setChanges((last) => ({ ...last, [name]: value })),
    /** Takes what is saved in place of what was typed. */
    take: (name: string) => {
      setChanges((last) =>
        Object.fromEntries(Object.entries(last).filter(([one]) => one !== name)),
      );
      setMeanwhile((last) => last.filter((one) => one !== name));
    },
    /** What was typed while it was being saved stays a change. */
    keep: (sent: Values) => {
      setSaved((last) => ({ ...last, ...sent }));
      setMeanwhile([]);
    },
    discard: () => {
      setChanges({});
      setMeanwhile([]);
    },
    seen: () => setMeanwhile((last) => last.filter((name) => changed.includes(name))),
  };
}
