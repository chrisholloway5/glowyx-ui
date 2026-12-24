/** Turns a scene into what the panel prints: coloured code, with a slot wherever a control writes. */
import type { Run, Slot, Template } from "../../../apps/docs/src/site/panel/print.ts";
import { inkTsx } from "./ink.ts";
import type { Scene, Tag } from "./tags.ts";
import { field, list } from "./tree.ts";

/** A part of coloured code, by places in the text. */
function cut(runs: readonly (readonly [Run[0], string])[], from: number, to: number): Run[] {
  const out: Run[] = [];
  let at = 0;
  for (const [ink, text] of runs) {
    const piece = text.slice(Math.max(0, from - at), Math.max(0, to - at));
    if (piece) out.push([ink, piece]);
    at += text.length;
    if (at >= to) break;
  }
  return out;
}

function slotOf(tag: Tag, scene: Scene, inked: ReturnType<typeof inkTsx>) {
  const { code } = scene;
  const { part, opening, element, attributes, text } = tag;
  // An element with nothing but words is laid out as a whole: they move when its tag grows.
  const whole = text !== undefined || opening.selfClosing === true;
  const { start } = opening;
  const end = whole ? element.end : opening.end;
  const lineStart = code.lastIndexOf("\n", start - 1) + 1;
  const before = code.slice(lineStart, start);
  const newline = code.indexOf("\n", end);
  const after = code.slice(end, newline === -1 ? undefined : newline);
  const indent = before.length - before.trimStart().length;
  const alone = before.trim() === "" && (whole ? /^[),;]*$/.test(after) : after === "");
  const returned = before.trim() === "return" && whole && after === ";";

  const typed = field(opening, "typeArguments");
  let from = typed?.end ?? field(opening, "name")?.end ?? start;
  const margin = `\n${" ".repeat(indent + 2)}`;
  const slot: Slot = {
    part,
    raw: cut(inked, start, end),
    indent,
    breaks: alone ? "line" : returned ? "return" : "never",
    attributes: attributes.map(({ prop, node }) => {
      // With a comment that stands before it.
      const gap = code.slice(from, node.start);
      const runs = cut(inked, node.start - gap.trimStart().length, node.end);
      from = node.end;
      const last = runs.at(-1);
      if (last) runs[runs.length - 1] = [last[0], last[1].trimEnd()];
      return [prop, runs.map(([ink, each]): Run => [ink, each.replaceAll(margin, "\n")])] as const;
    }),
    ...(typed && { type: cut(inked, typed.start, typed.end) }),
    end: opening.selfClosing === true ? "/>" : ">",
    ...(text !== undefined && { text }),
  };
  return { start, end, slot };
}

export function templateOf(scene: Scene, parts: Iterable<string>): Template {
  const inked = inkTsx(scene.code.trimEnd(), scene.tree);
  const slots = [...parts]
    .flatMap((part) => {
      const tag = scene.tags.get(part);
      return tag ? [slotOf(tag, scene, inked)] : [];
    })
    .sort((a, b) => a.start - b.start);
  const pieces: (Run | Slot)[] = [];
  let at = 0;
  let head = 0;
  const copy = (to: number) => {
    if (to > at) pieces.push(...cut(inked, at, to));
    at = Math.max(at, to);
  };
  const { start } = scene.body;
  for (const slot of slots) {
    if (at <= start && slot.start >= start) {
      copy(start);
      head = pieces.length;
    }
    copy(slot.start);
    pieces.push(slot.slot);
    at = slot.end;
  }
  if (slots.length === 0) {
    copy(start);
    head = pieces.length;
  }
  copy(scene.code.trimEnd().length);
  return { pieces, head };
}

/**
 * The scene as a module that the panel draws: its parts take what the visitor chooses. Nothing else
 * in it differs from the code on the page.
 */
export function moduleOf(
  scene: Scene,
  parts: ReadonlySet<string>,
  wrap: (part: string, name: string) => string,
): { code: string; component: string } {
  const { code, tree, body, component } = scene;
  const changes: { start: number; end: number; text: string }[] = [];
  let imports = 0;
  for (const node of list(tree.program, "body")) {
    if (node.type !== "ImportDeclaration") continue;
    imports = node.end;
    const source = field(node, "source");
    if (source?.value !== "glowyx-ui") continue;
    for (const each of list(node, "specifiers")) {
      const name = String(field(each, "imported")?.name);
      if (parts.has(name)) {
        changes.push({ start: each.start, end: each.end, text: `${name} as __${name}` });
      }
    }
  }
  const wrapped = [...parts].map((part) => `const ${part} = ${wrap(part, `__${part}`)};`);
  changes.push({ start: imports, end: imports, text: `\n\n${wrapped.join("\n")}\n` });
  if (component) {
    const declared = field(body, "declaration");
    changes.push({ start: body.start, end: declared?.start ?? body.start, text: "" });
  } else {
    const drawn = field(body, "expression") ?? body;
    changes.push({
      start: body.start,
      end: drawn.start,
      text: "function __Scene() {\n  return (\n",
    });
    changes.push({ start: drawn.end, end: body.end, text: "\n  );\n}" });
  }
  let out = code;
  for (const { start, end, text } of changes.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, start) + text + out.slice(end);
  }
  return { code: out.replace(/^["']use client["'];?\n*/, ""), component: component ?? "__Scene" };
}
