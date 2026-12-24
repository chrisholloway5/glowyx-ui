/** What the live panel of a piece shows: the scene, and the controls that change it. */
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { DrawnItem, Item } from "../../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../../apps/docs/src/content/kinds.ts";
import { usageSnippet } from "../../../apps/docs/src/content/snippets.ts";
import { withoutNotes } from "../../../apps/docs/src/site/code/without-notes.ts";
import { type Control, TEXT } from "../../../apps/docs/src/site/panel/control.ts";
import { ENTRIES, repo, sourceOf } from "../../items/load.ts";
import { readModule } from "../../items/modules.ts";
import { controlFor, fold, rankOf, textControl } from "./choose.ts";
import { readScene, type Scene } from "./tags.ts";

export interface Panel {
  /** The example's key, "usage", or "playground" for a file in src/playgrounds. */
  scene: string;
  controls: readonly Control[];
}

export type Stage = "center" | "wide" | "fill";

/** How the stage's own button works. */
export interface Moves {
  /** The part whose `paused` it is. Without one, the scene has a button of its own. */
  part?: string;
  /** `always`: it moves without end. `once`: it can be played again. */
  how: "always" | "once";
  /** The part whose `loop` makes the difference between the two. */
  loop?: string;
}

export interface FoundPanel extends Panel {
  item: DrawnItem;
  read: Scene;
  stage: Stage;
  moves?: Moves;
}

const ENOUGH = 2;
const DOCS = join(repo, "apps", "docs", "src");
const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

const readText = (path: string) => (existsSync(path) ? read(path) : undefined);

/** The code of a scene, by its key. */
function codeOf(item: DrawnItem, key: string): string | undefined {
  if (key === "usage") return `${usageSnippet(item)}\n`;
  const folder = key === "playground" ? "playgrounds" : "examples";
  const code = readText(join(DOCS, folder, `${key === "playground" ? item.id : key}.tsx`));
  return code && withoutNotes(code);
}

/** A file that nobody but the reader has, such as "/ana.jpg". An example draws a stand-in for it. */
const asksForFile = /"\/[^"]*\.(?:avif|gif|jpe?g|m4a|mp3|mp4|png|svg|vtt|webm|webp)"/;

/** The parts of a piece: what its own file exports. */
function partsOf(item: DrawnItem): ReadonlySet<string> {
  const path = sourceOf(item);
  const source = path && readText(join(repo, path));
  if (!path || !source) return new Set();
  return new Set(
    readModule(path, source).exports.flatMap(({ name, type }) => (type ? [] : [name])),
  );
}

const pascal = (id: string) =>
  id.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());

/** The part that a piece is named after, or else the first that its tables describe. */
export function mainPart(item: DrawnItem, parts: ReadonlySet<string>): string | undefined {
  const named = pascal(item.id);
  if (parts.has(named)) return named;
  return item.props.find(({ component }) => parts.has(component))?.component;
}

function controlsIn(item: DrawnItem, scene: Scene, parts: ReadonlySet<string>): Control[] {
  const main = mainPart(item, parts);
  const controls: Control[] = [];
  for (const { component: part, rows } of item.props) {
    const tag = parts.has(part) ? scene.tags.get(part) : undefined;
    if (!tag) continue;
    const isMain = part === main;
    const own = Object.entries(rows).flatMap(([prop, row]) =>
      // The words between the tags have a control of their own.
      prop === TEXT ? [] : (controlFor({ item, tag, prop, row, main: isMain }) ?? []),
    );
    const axes = isMain ? Object.keys(item.variants?.axes ?? {}) : [];
    const place = (control: Control) => {
      if (control.prop === "open") return -1;
      const axis = axes.indexOf(control.prop);
      return axis === -1 ? axes.length + Math.max(1, rankOf(control)) : axis;
    };
    if (isMain && tag.text !== undefined) controls.push(textControl(part, tag.text));
    controls.push(...own.sort((a, b) => place(a) - place(b)));
  }
  return controls;
}

/** Whether the scene has a button of its own that stops the motion. */
const hasOwnPause = ({ tags }: Scene) =>
  [...tags.values()].some(({ attributes }) =>
    attributes.some(({ prop, literal }) => prop === "paused" && !literal),
  );

/** A stage's Pause, Play and Play again. */
function movesOf(item: DrawnItem, scene: Scene, parts: ReadonlySet<string>): Moves | undefined {
  for (const { component: part, rows } of item.props) {
    const tag = parts.has(part) ? scene.tags.get(part) : undefined;
    if (!tag || rows.paused?.type !== "boolean" || item.panel?.pausesMotion === false) continue;
    // A part with `showToggle`, such as Live Chart, shows a Pause itself. The stage's would be a second one.
    const own = hasOwnPause(scene) || rows.showToggle?.default === "true";
    return { ...(!own && { part }), how: "always", ...(rows.loop && !own && { loop: part }) };
  }
  if (item.kind !== "effect") return undefined;
  // One with a `duration` alone, such as Flip Card, waits for the pointer or a press: nothing would play.
  const plays = item.props.some(
    ({ component, rows }) => scene.tags.has(component) && "replay" in rows,
  );
  return plays ? { how: "once" } : undefined;
}

function stageOf(item: DrawnItem, scene: Scene): Stage {
  if (item.panel?.stage) return item.panel.stage;
  if (item.category === "background-effects") return "fill";
  if (item.kind === "chart") return "wide";
  // An example that asks for the whole width gets it.
  return /className="(?:[^"]* )?w-full\b/.test(scene.code.slice(scene.body.start)) ||
    ["Table", "Form", "DataTable"].some((name) => scene.names.includes(name))
    ? "wide"
    : "center";
}

function find(item: DrawnItem): FoundPanel | undefined {
  if (item.panel?.none) return undefined;
  const parts = partsOf(item);
  const [first, ...others] = item.examples;
  const keys = existsSync(join(DOCS, "playgrounds", `${item.id}.tsx`))
    ? ["playground"]
    : item.panel?.example
      ? [item.panel.example]
      : [first, "usage", ...others];
  const found: { read: Scene; controls: Control[] }[] = [];
  for (const key of keys) {
    const code = codeOf(item, key);
    // The usage is drawn as it is written: its picture would be missing.
    if (!code || (key === "usage" && asksForFile.test(code))) continue;
    const scene = readScene(key, code);
    if (!scene) continue;
    const controls = controlsIn(item, scene, parts);
    if (controls.length > 0) found.push({ read: scene, controls });
  }
  const most = Math.max(0, ...found.map(({ controls }) => controls.length));
  const enough = found.filter(({ controls }) => controls.length >= Math.min(ENOUGH, most));
  // An example with a Pause of its own comes second: the stage has that button, and its code says `paused`.
  const best = enough.find(({ read }) => !hasOwnPause(read)) ?? enough[0];
  if (!best) return undefined;
  const moves = movesOf(item, best.read, parts);
  return {
    item,
    scene: best.read.key,
    stage: stageOf(item, best.read),
    read: best.read,
    controls: fold(best.controls),
    ...(moves && { moves }),
  };
}

const known = new Map<string, { item: Item; panel: FoundPanel | undefined }>();
const require = createRequire(import.meta.url);

/** An entry by its id, read at once. */
function entryOf(id: string): Item | undefined {
  const path = join(repo, ENTRIES, `${id}.ts`);
  return existsSync(path) ? (require(path) as { default?: Item }).default : undefined;
}

/** All there is to know of a piece's panel, for the script that writes it. */
export function findPanel(piece: string | Item): FoundPanel | undefined {
  const id = typeof piece === "string" ? piece : piece.id;
  const before = known.get(id);
  if (before && (typeof piece === "string" || before.item === piece)) return before.panel;
  const item = typeof piece === "string" ? entryOf(piece) : piece;
  if (!item) return undefined;
  const panel = isDrawn(item) ? find(item) : undefined;
  known.set(id, { item, panel });
  return panel;
}

/** The live panel of a piece: which of its scenes it shows, and its controls. None: `undefined`. */
export const panelOf = (piece: string | Item): Panel | undefined => findPanel(piece);
