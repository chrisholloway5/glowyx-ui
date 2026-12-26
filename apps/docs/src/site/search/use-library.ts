import { useCallback, useEffect, useState } from "react";
import { type NameRow, readyInSteps } from "../find-pieces";
import { pause } from "../pause";
import { type Library, makeReady } from "./rank";
import { type Folder, folders, loadParts, loadRows, loadTexts } from "./rows";

/** Outlives the dialog and the header, which each page draws anew. */
let kept: Library = { rows: {} };

const hasNames = ({ rows }: Library) => rows.components !== undefined;
const isWhole = ({ rows, texts, parts }: Library) =>
  folders.every((folder) => rows[folder]) && texts !== undefined && parts !== undefined;

const pieces = folders.filter((folder) => folder !== "icons");

/** Does the slow part of a first search in short steps, one folder at a time. */
async function prepare({ rows, ...rest }: Library): Promise<void> {
  for (const folder of pieces) {
    await pause();
    makeReady({ rows: { [folder]: rows[folder] }, ...rest });
  }
}

async function bring(show: (library: Library) => void): Promise<void> {
  if (!hasNames(kept)) {
    const lists = await Promise.all(
      pieces.map(async (folder): Promise<[Folder, readonly NameRow[]]> => {
        return [folder, await loadRows(folder)];
      }),
    );
    show({ rows: Object.fromEntries(lists) });
  }
  if (isWhole(kept)) return;
  const words = async () => {
    const [texts, parts] = await Promise.all([loadTexts(), loadParts(), prepare(kept)]);
    await prepare({ rows: kept.rows, texts, parts });
    show({ ...kept, texts, parts });
  };
  /** The names of the drawings are more than all others, which don't wait for them. */
  const drawings = async () => {
    const icons = await loadRows("icons");
    await readyInSteps(icons, pause);
    show({ ...kept, rows: { ...kept.rows, icons } });
  };
  await Promise.all([words(), drawings()]);
}

/**
 * What search knows so far: first the names of the pieces, which find most things, then props, headings,
 * sentences and the drawings. Each file is fetched once a visit, and nothing before this is called.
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
