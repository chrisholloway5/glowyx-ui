import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { repo } from "../items/load.ts";

/** Figma's own types: installed, or in a folder that FIGMA_TYPINGS names. */
const typings = process.env.FIGMA_TYPINGS ?? join(repo, "node_modules", "@figma", "plugin-typings");
const folder = mkdtempSync(join(tmpdir(), "figma-api-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const slashed = (path: string) => path.replaceAll("\\", "/");

/** What the compiler says of a file that sees Figma's types and ours. */
function compile(lines: readonly string[]): string {
  const ours = slashed(join(repo, "apps", "figma", "src", "api.ts"));
  writeFileSync(
    join(folder, "check.ts"),
    [`import type * as ours from "${ours}";`, ...lines].join("\n"),
  );
  const options = {
    ...{ strict: true, noEmit: true, skipLibCheck: true, allowImportingTsExtensions: true },
    ...{ target: "ES2022", lib: ["ES2022"], module: "NodeNext", moduleResolution: "NodeNext" },
    types: [],
  };
  const files = ["check.ts", slashed(join(typings, "index.d.ts"))];
  writeFileSync(join(folder, "tsconfig.json"), JSON.stringify({ compilerOptions: options, files }));
  const compiler = join(repo, "node_modules", "typescript", "bin", "tsc");
  try {
    return execFileSync(process.execPath, [compiler, "-p", folder], { encoding: "utf8" });
  } catch (error) {
    return String((error as { stdout?: string }).stdout ?? error);
  }
}

describe.skipIf(!existsSync(typings))(
  "the part of Figma's API that the plugin is written for",
  () => {
    it("is in Figma's own types as we have it", () => {
      expect(
        compile(["declare const figma: PluginAPI;", "export const api: ours.Figma = figma;"]),
      ).toBe("");
    });

    it("takes the paints and effects that the plugin gives", () => {
      expect(
        compile([
          "declare const paint: ours.Paint;",
          "declare const effect: ours.Effect;",
          "export const all: [Paint, Effect] = [paint, effect];",
        ]),
      ).toBe("");
    });

    it("would be told apart from another", () => {
      expect(compile(["export const paint: Paint = { type: 'SOLID', color: { r: 1 } };"])).toMatch(
        /error TS/,
      );
    });
  },
);
