import { files } from "../lists/files.ts";
import { items } from "../lists/items.ts";
import { isDrawn } from "./kinds.ts";
import { readRepo } from "./repo.ts";

const effects = items.filter((item) => item.kind === "effect");
const takes = (effect: (typeof effects)[number], prop: string) =>
  effect.props.some(({ rows }) => prop in rows);

/** Every effect, by its id, in one of three lists: its props say which. */
export const effectLists = {
  /** Never stop, so they take `paused`. */
  moving: effects.filter((effect) => takes(effect, "paused")).map(({ id }) => id),
  /** Play once, and again when `replay` changes. */
  ending: effects
    .filter((effect) => !takes(effect, "paused") && takes(effect, "replay"))
    .map(({ id }) => id),
  /** Move with the pointer, a press or the page. */
  answering: effects
    .filter((effect) => !takes(effect, "paused") && !takes(effect, "replay"))
    .map(({ id }) => id),
};

const COMMENTS = /\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm;
const codeOf = (path: string) => {
  const extension = path.startsWith("components/") ? "tsx" : "ts";
  return readRepo(`packages/ui/src/${path}.${extension}`).replace(COMMENTS, "");
};

/** The pieces whose own file or shared code has this in it, without those that only build on such a piece. */
function piecesWith(pattern: RegExp): string[] {
  const found = new Map<string, boolean>();
  const has = (path: string) => {
    if (!found.has(path)) found.set(path, pattern.test(codeOf(path)));
    return found.get(path) === true;
  };
  return items
    .filter(isDrawn)
    .filter(({ id }) =>
      (files[id] ?? []).some(
        (path, i) => (i === 0 || !path.startsWith("components/")) && has(path),
      ),
    )
    .map(({ id }) => id);
}

const isEffect = new Set(effects.map(({ id }) => id));

/** The components that put a style element into the page, besides the effects, which all may. */
export const styleElements = (): string[] =>
  piecesWith(/<style\b/).filter((id) => !isEffect.has(id));

/** The pieces that draw with a picture whose data is in the CSS. */
export const dataPictures = (): string[] => piecesWith(/url\(data:/);
