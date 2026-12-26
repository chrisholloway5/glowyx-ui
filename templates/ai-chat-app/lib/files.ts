import { useEffect, useSyncExternalStore } from "react";
import { readAll, remove, write } from "./database";
import { hear, tell } from "./tabs";
import type { OwnFile } from "./types";

/** What the page takes: files that are text as they are. A PDF would need a program that reads it. */
export const accepted =
  ".txt,.md,.markdown,.csv,.tsv,.json,.html,.css,.js,.ts,.py,.sql,.xml,.yaml,.yml,.log,text/*";
/** The greatest size of one, in bytes. */
export const MOST = 400_000;

interface State {
  ready: boolean;
  files: readonly OwnFile[];
}

let state: State = { ready: false, files: [] };
const listeners = new Set<() => void>();
let loading: Promise<void> | undefined;

function become(next: Partial<State>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

const newestFirst = (files: readonly OwnFile[]) => [...files].sort((a, b) => b.added - a.added);

async function load() {
  const files = await readAll<OwnFile>("files").catch(() => []);
  become({ ready: true, files: newestFirst(files) });
}

/** Resolves once the files of this browser are known. */
export function filesReady(): Promise<void> {
  if (!loading) {
    loading = load();
    hear(({ kind }) => {
      if (kind === "files" || kind === "cleared") void load();
    });
  }
  return loading;
}

export const ownFile = (id: string) => state.files.find((file) => file.id === id);

export const ownFiles = () => state.files;

export interface Taken {
  files: OwnFile[];
  /** Those that it couldn't take, with the reason. */
  refused: { name: string; why: string }[];
  /** Whether the browser keeps them. If not, they are there until the page is closed. */
  kept: boolean;
}

/** Reads files that somebody has chosen, and keeps their text. */
export async function takeFiles(chosen: readonly File[]): Promise<Taken> {
  await filesReady();
  const taken: Taken = { files: [], refused: [], kept: true };
  for (const file of chosen) {
    if (file.size > MOST) {
      taken.refused.push({ name: file.name, why: `it is larger than ${MOST / 1000} kB` });
      continue;
    }
    const text = await file.text().catch(() => "\0");
    // A picture or a program, whatever its name says.
    if (/\0|\uFFFD{2}/.test(text)) taken.refused.push({ name: file.name, why: "it holds no text" });
    else taken.files.push(fileOf(file.name, text));
  }
  taken.kept = await keepFiles(taken.files);
  return taken;
}

export const fileOf = (name: string, text: string): OwnFile => ({
  id: `own-${crypto.randomUUID()}`,
  name,
  text,
  size: new Blob([text]).size,
  added: Date.now(),
});

/** Puts files among those of this browser, new ones or some that were taken away. */
export async function keepFiles(files: readonly OwnFile[]): Promise<boolean> {
  if (files.length === 0) return true;
  become({ files: newestFirst([...state.files, ...files]) });
  try {
    await write({ files });
    tell({ kind: "files" });
    return true;
  } catch {
    return false;
  }
}

export async function dropFile(id: string) {
  become({ files: state.files.filter((file) => file.id !== id) });
  await remove(["files"], [id]).catch(() => {});
  tell({ kind: "files" });
}

export function forgetFiles() {
  become({ files: [] });
}

const nothing: State = { ready: false, files: [] };

export function useFiles(): State {
  useEffect(() => void filesReady(), []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => nothing,
  );
}
