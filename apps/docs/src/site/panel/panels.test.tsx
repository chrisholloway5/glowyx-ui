import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isDrawn } from "../../content/kinds.ts";
import { items } from "../../lists/items.ts";
import { type Control, givenBy, keyOf, TEXT, type Values, writtenBy } from "./control.ts";
import { GivenContext } from "./controlled.tsx";
import { copyOf, print, type Template } from "./print.ts";

interface Module {
  Scene: ComponentType;
  controls: readonly Control[];
  template: Template;
}

/** Written before the tests by scripts/docs/write-pages.ts. */
const modules = import.meta.glob<Module>("../../generated/panels/*.tsx");
const examples = import.meta.glob<{ default: ComponentType }>("../../examples/*.tsx");
const idOf = (path: string) => path.replace(/^.*\/|\.tsx$/g, "");
const repo = join(import.meta.dirname, "..", "..", "..", "..", "..");

/** Every other value of a control that is worth a try. */
function others({ kind, prop, start, options, range, default: usual }: Control): unknown[] {
  if (options) return options.filter((option) => option !== start);
  if (kind === "switch") return [!start];
  if (kind === "colors") {
    return [Array.isArray(start) ? start.map(() => "oklch(0.6 0.2 30)") : "#2563eb"];
  }
  if (range) return range.slice(0, 2).filter((value) => value !== start);
  if (kind === "number") return [Number(start ?? 1) + 1];
  const words = ['Say "hi" & <wave>', "A longer piece of text than most people would type in here"];
  return usual === "" || prop !== TEXT ? words : [...words, ""];
}

/** Each other value by itself, and everything changed at once. */
function states(controls: readonly Control[]): Values[] {
  const all: Record<string, unknown> = {};
  const single = controls.flatMap((control) =>
    others(control).map((value) => {
      all[keyOf(control)] = value;
      return { [keyOf(control)]: value };
    }),
  );
  return [...single, all];
}

const codeOf = ({ template, controls }: Module, values: Values) =>
  copyOf(print(template, givenBy(controls, values), writtenBy(controls, values)));

const spies = () =>
  (["error", "warn"] as const).map((name) => vi.spyOn(console, name).mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe.each(Object.keys(modules).map((path) => [idOf(path), path] as const))(
  "%s",
  (_id, path) => {
    const load = async () => (await modules[path]?.()) as Module;

    it("draws the example itself, and prints it, while nothing is changed", async () => {
      const module = await load();
      const { runs } = print(module.template, {});
      const code = runs.map(([, text]) => text).join("");
      const file = Object.keys(examples).find(
        (each) =>
          readFileSync(join(import.meta.dirname, each), "utf8")
            .replaceAll("\r\n", "\n")
            .trimEnd() === code,
      );
      const { Scene } = module;
      const html = renderToString(<Scene />);
      expect(html).not.toBe("");
      if (!file) return;
      const example = await examples[file]?.();
      expect(html).toBe(example && renderToString(<example.default />));
    });

    it("draws every value without a word in the console, and prints it", async () => {
      const module = await load();
      const { Scene, controls } = module;
      const said = spies();
      const before = codeOf(module, {});
      for (const values of states(controls)) {
        const name = JSON.stringify(values);
        expect(codeOf(module, values), name).not.toBe(before);
        renderToString(
          <GivenContext value={givenBy(controls, values)}>
            <Scene />
          </GivenContext>,
        );
        for (const spy of said) expect(spy.mock.calls, name).toEqual([]);
      }
    });
  },
);

it("prints code as the formatter does", async () => {
  const folder = mkdtempSync(join(tmpdir(), "glowyx-panels-"));
  const biome = join(repo, "node_modules", "@biomejs", "biome", "bin", "biome");
  /** What the formatter makes of each file, at 80 columns. */
  const formatted = (files: ReadonlyMap<string, string>) => {
    for (const [name, code] of files) writeFileSync(join(folder, name), code);
    const options = ["--write", "--config-path", folder, folder];
    execFileSync(process.execPath, [biome, "format", ...options], { cwd: folder, stdio: "pipe" });
    return new Map(
      [...files.keys()].map((name) => [name, readFileSync(join(folder, name), "utf8")] as const),
    );
  };
  // JSX that stands alone is a statement, which the formatter ends with a semicolon.
  const asFile = (code: string) => `${code}${code.endsWith(">") ? ";" : ""}\n`;
  try {
    writeFileSync(
      join(folder, "biome.json"),
      JSON.stringify({ root: true, formatter: { indentStyle: "space", lineWidth: 80 } }),
    );
    const all = await Promise.all(
      Object.entries(modules).map(async ([path, load]) => [idOf(path), await load()] as const),
    );
    const starts = new Map(all.map(([id, module]) => [`${id}.tsx`, asFile(codeOf(module, {}))]));
    const opened = formatted(starts);
    const states80 = all.flatMap(([id, module]) => {
      // The examples are 100 columns wide. Where one uses them, the formatter changes more than a tag.
      if (opened.get(`${id}.tsx`) !== starts.get(`${id}.tsx`)) return [];
      // A tag among words stays on its line, and the words round it stay where they are.
      const inWords = new Set(
        module.template.pieces.flatMap((piece) =>
          "part" in piece && piece.breaks === "never" ? [piece.part] : [],
        ),
      );
      const controls = module.controls.filter(({ part }) => !inWords.has(part));
      return states(controls).map(
        (values, index) => [`${id}.${index}.tsx`, asFile(codeOf(module, values))] as const,
      );
    });
    const printed = new Map(states80);
    expect(printed.size).toBeGreaterThan(200);
    const right = formatted(printed);
    const wrong = [...printed].filter(([name, code]) => right.get(name) !== code);
    expect(
      wrong.map(([name, code]) => `${name}\n${code}\nis wanted as\n${right.get(name)}`),
    ).toEqual([]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 300_000);

it("gives nearly every drawn piece something to change", async () => {
  const drawn = items.filter(isDrawn);
  const counts = await Promise.all(
    drawn.map(async ({ id, panel }) => {
      const none = panel && "none" in panel;
      const module = await modules[`../../generated/panels/${id}.tsx`]?.();
      return { id, none, count: module?.controls.length ?? 0 };
    }),
  );
  const asked = counts.filter(({ none }) => !none);
  const without = (least: number) => asked.filter(({ count }) => count < least).map(({ id }) => id);
  expect(without(1).length / asked.length, without(1).join(", ")).toBeLessThanOrEqual(0.1);
  expect(without(2).length / asked.length, without(2).join(", ")).toBeLessThanOrEqual(0.2);
});
