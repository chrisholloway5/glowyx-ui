/** Keeps what was read, a file for each piece, so that only what has changed is read again. */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { KitEffectStyle, KitTextStyle, KitVariable } from "../../apps/figma/src/kit.ts";
import { repo } from "../items/load.ts";
import type { IconCategory } from "./icons.ts";
import type { ReadComponent, Spot } from "./piece.ts";

/**
 * In no commit: it can always be made again. A run that shares its worktree with another names a folder
 * of its own, as it does for the app of the pieces (PIECES_DIR).
 */
export const STORE = resolve(
  process.env.FIGMA_DIR || join(repo, "node_modules", ".cache", "glowyx", "figma"),
);

/** A piece as it was read. */
export interface Kept {
  /** Of everything it was made from. */
  hash: string;
  /** Why it isn't in the kit, if it isn't. */
  left?: string;
  /** Why some of its parts aren't, by the ids of their sets. */
  without?: Record<string, string>;
  component?: ReadComponent;
  /** Colours without a name in the library that it needs. */
  made: KitVariable[];
  /** PNG files as base64. */
  pictures: Record<string, string>;
  odd: Record<string, number>;
  gave: Record<string, number>;
  /** Where each variant was on its page, in the order of the page. */
  spots: Spot[];
}

/** The library's variables and the styles made of them. */
export interface KeptVariables {
  hash: string;
  variables: KitVariable[];
  /** Colours without a name in the library that the styles need. */
  made: KitVariable[];
  textStyles: KitTextStyle[];
  effectStyles: KitEffectStyle[];
}

function read<T>(name: string, folder: string): T | undefined {
  const file = join(folder, `${name}.json`);
  if (!existsSync(file)) return undefined;
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    // It was cut off as it was written. It is read from the library again.
    return undefined;
  }
}

/** In one step, for another run may read it at this moment. */
function write(name: string, value: unknown, folder: string): void {
  mkdirSync(folder, { recursive: true });
  const file = join(folder, `${name}.json`);
  writeFileSync(`${file}.${process.pid}`, JSON.stringify(value));
  renameSync(`${file}.${process.pid}`, file);
}

export const readKept = (id: string, folder = STORE) => read<Kept>(id, folder);
export const keep = (id: string, kept: Kept, folder = STORE) => write(id, kept, folder);

/** The drawings of the icons, by category. */
export interface KeptIcons {
  hash: string;
  icons: IconCategory[];
}

/** No piece is called so. */
const VARIABLES = "_variables";
export const readKeptVariables = (folder = STORE) => read<KeptVariables>(VARIABLES, folder);
export const keepVariables = (kept: KeptVariables, folder = STORE) =>
  write(VARIABLES, kept, folder);

const ICONS = "_icons";
export const readKeptIcons = (folder = STORE) => read<KeptIcons>(ICONS, folder);
export const keepIcons = (kept: KeptIcons, folder = STORE) => write(ICONS, kept, folder);
