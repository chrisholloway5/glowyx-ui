import { useCallback, useEffect, useState } from "react";
import type { NameRow } from "../find-pieces";
import { type Library, makeReady } from "./rank";
import { type Folder, folders, loadParts, loadRows, loadTexts } from "./rows";

/** Outlives the dialog and the header, which each page draws anew. */
let kept: Library = { rows: {} };

const hasNames = ({ rows }: Library) => rows.components !== undefined;
const isWhole = (library: Library) =>
  hasNames(library) && library.texts !== undefined && library.parts !== undefined;

/** Lets the browser draw and take keys in between. */
const pause = () =>
  new Promise<void>((resolve) => {
    if ("requestIdleCallback" in window) requestIdleCallback(() => resolve(), { timeout: 100 });
    else setTimeout(resolve, 0);
  });

/** Does the slow part of a first search in short steps, one folder at a time. */
async function prepare({ rows, ...rest }: Library): Promise<void> {
  for (const folder of folders) {
    await pause();
    makeReady({ rows: { [folder]: rows[folder] }, ...rest });
  }
}

async function bring(show: (library: Library) => void): Promise<void> {
  if (!hasNames(kept)) {
    const lists = await Promise.all(
      folders.map(async (folder): Promise<[Folder, readonly NameRow[]]> => {
        return [folder, await loadRows(folder)];
      }),
    );
    show({ rows: Object.fromEntries(lists) });
  }
  if (isWhole(kept)) return;
  const [texts, parts] = await Promise.all([loadTexts(), loadParts(), prepare(kept)]);
  const whole = { rows: kept.rows, texts, parts };
  await prepare(whole);
  show(whole);
}

/**
 * What search knows so far: first the names, which find most things, then props, headings and
 * sentences. Each file is fetched once a visit, and nothing before this is called.
 */
export function useLibrary() {
  const [library, setLibrary] = useState(kept);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another round tries again
  useEffect(() => {
    let gone = false;
    setFailed(false);
    bring((next) => {
      kept = next;
      if (!gone) setLibrary(next);
    }).catch(() => {
      if (!gone) setFailed(true);
    });
    return () => {
      gone = true;
    };
  }, [round]);

  return {
    library,
    /** The names are here: most searches have their answer. */
    named: hasNames(library),
    /** More may still come. */
    pending: !failed && !isWhole(library),
    failed,
    retry: useCallback(() => setRound((last) => last + 1), []),
  };
}
