import { files } from "../lists/files.ts";
import { items } from "../lists/items.ts";
import { isDrawn } from "./kinds.ts";
import { readPackage } from "./repo.ts";

const COMMENTS = /\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm;
const codeOf = (path: string) => readPackage(path).replace(COMMENTS, "");

const effects = items.filter((item) => item.kind === "effect");
const takes = (effect: (typeof effects)[number], prop: string) =>
  effect.props.some(({ rows }) => prop in rows);
/** Whatever moves asks first whether somebody wants less of it. */
const asksFirst = ({ id }: (typeof effects)[number]) =>
  (files[id] ?? []).some((path) => /motion-reduce:|motion-safe:|reduced-motion/.test(codeOf(path)));
/** What an effect does: its props say it, or else its code. */
function wayOf(effect: (typeof effects)[number]): "moving" | "ending" | "answering" | "still" {
  if (takes(effect, "paused")) return "moving";
  if (takes(effect, "replay")) return "ending";
  return asksFirst(effect) ? "answering" : "still";
}
const effectsThatAre = (way: ReturnType<typeof wayOf>) =>
  effects.filter((effect) => wayOf(effect) === way).map(({ id }) => id);

/** Every effect, by its id, in one of four lists. */
export const effectLists = {
  /** Never stop, so they take `paused`. */
  moving: effectsThatAre("moving"),
  /** Play once, and again when `replay` changes. */
  ending: effectsThatAre("ending"),
  /** Move with the pointer, a press or the page. */
  answering: effectsThatAre("answering"),
  /** Pictures. */
  still: effectsThatAre("still"),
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

/** The pieces that write data for search engines into the page, which is a script element that never runs. */
export const pageData = (): string[] => piecesWith(/<script\b[^>]*"application\/ld\+json"/);

/** The pieces that show a page, or a player, of another site if an app names one. */
export const frames = (): string[] => piecesWith(/<iframe\b/);
