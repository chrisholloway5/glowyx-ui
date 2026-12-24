"use client";

import { useEffect, useState } from "react";
import { withBasePath } from "./base-path";
import type { NameRow } from "./find-pieces";

const asked = new Map<string, Promise<readonly NameRow[]>>();

function loadRows(folder: string): Promise<readonly NameRow[]> {
  const known = asked.get(folder);
  if (known) return known;
  const loading = fetch(withBasePath(`/search/${folder}.json`)).then((response) => {
    if (!response.ok) throw new Error(`${response.status}`);
    return response.json() as Promise<readonly NameRow[]>;
  });
  asked.set(folder, loading);
  loading.catch(() => asked.delete(folder));
  return loading;
}

/**
 * The names of all pieces of a folder, for a filter: fetched once it is `wanted`. A page has its own
 * pieces in the HTML, so until then nobody misses them.
 */
export function usePieceRows(folder: string, wanted: boolean) {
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
