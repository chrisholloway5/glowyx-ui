"use client";

import { useEffect, useState } from "react";
import type { NameRow } from "./find-pieces";
import { type Folder, loadRows } from "./search/rows";

/**
 * The names of all pieces of a folder, for a filter: fetched once it is `wanted`. A page has its own
 * pieces in the HTML, so until then nobody misses them.
 */
export function usePieceRows(folder: Folder, wanted: boolean) {
  const [rows, setRows] = useState<readonly NameRow[]>();
  const [failed, setFailed] = useState(false);
  const ask = wanted && !rows && !failed;
  useEffect(() => {
    if (!ask) return;
    let gone = false;
    loadRows(folder).then(
      (loaded) => gone || setRows(loaded),
      () => gone || setFailed(true),
    );
    return () => {
      gone = true;
    };
  }, [ask, folder]);
  return { rows, failed, retry: () => setFailed(false) };
}
