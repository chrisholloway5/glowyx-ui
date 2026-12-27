import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { items } from "../lists/items";
import type { HookItem } from "./item";
import button from "./items/button";
import tooltip from "./items/tooltip";
import { isDrawn } from "./kinds";
import { importStatement, usageSnippet } from "./snippets";

describe("importStatement", () => {
  it("keeps a short import on one line", () => {
    expect(importStatement(["Button"], "glowyx-ui")).toBe('import { Button } from "glowyx-ui";');
  });

  it("puts one name per line when the import would pass 80 characters", () => {
    const names = ["Dialog", "DialogContent", "DialogDescription", "DialogHeader", "DialogTitle"];
    expect(importStatement(names, "glowyx-ui")).toBe(
      'import {\n  Dialog,\n  DialogContent,\n  DialogDescription,\n  DialogHeader,\n  DialogTitle,\n} from "glowyx-ui";',
    );
  });

  it("allows exactly 80 characters on one line", () => {
    const name = "A".repeat(80 - 'import {  } from "x";'.length);
    expect(importStatement([name], "x")).toHaveLength(80);
  });
});

/** Whether a server component can't render this code: it hands a component a function, or calls a hook. */
function needsClient(code: string): boolean {
  const inline = /\{\s*(?:async\s+)?(?:\w+|\([^)]*\))\s*=>/.test(code);
  const named = [...code.matchAll(/=\{(\w+)\}/g)].some(([, name]) =>
    new RegExp(`function ${name}\\(|const ${name} = (?:async )?(?:\\w+|\\([^)]*\\)) =>`).test(code),
  );
  const given = [...code.matchAll(/=\{(\w+)\}/g)].some(([, name]) =>
    new RegExp(`\\b${name}\\??: \\([^)]*\\) =>`).test(code),
  );
  return inline || named || given || /\buse[A-Z]\w*\(/.test(code);
}

const pieces = items.flatMap((item) => (isDrawn(item) || item.kind === "hook" ? [item] : []));

describe("usageSnippet", () => {
  it("imports what the tooltip usage renders, right after the glowyx-ui import", () => {
    const code = usageSnippet(tooltip);
    expect(code).toContain('import { Plus } from "lucide-react";');
    expect(
      code.startsWith(`${importStatement(tooltip.imports, "glowyx-ui")}\nimport { Plus }`),
    ).toBe(true);
    expect(code).toContain(`\n\n${tooltip.usage}`);
  });

  it("renders an entry without usageImports as before", () => {
    expect("usageImports" in button).toBe(false);
    expect(usageSnippet(button)).toBe(
      `${importStatement(button.imports, "glowyx-ui")}\n\n${button.usage}`,
    );
  });

  it('starts with "use client" on exactly the pages whose code a server component can\'t render', () => {
    for (const doc of pieces) {
      expect(usageSnippet(doc).startsWith('"use client";\n\nimport {'), doc.id).toBe(
        needsClient(doc.usage),
      );
    }
    expect(pieces.filter((doc) => doc.clientUsage).map((doc) => doc.id)).toEqual(
      expect.arrayContaining(["combobox", "toast"]),
    );
  });

  // Vite's template for React and TypeScript turns the two unused rules on, and its build runs tsc first.
  it("compiles in a new Vite app, on every page", () => {
    const root = join(import.meta.dirname, "..", "..", "..", "..");
    const dir = mkdtempSync(join(tmpdir(), "glowyx-usages-"));
    try {
      for (const doc of pieces) writeFileSync(join(dir, `${doc.id}.tsx`), usageSnippet(doc));
      // What a usage takes from a file of the app's own, such as "./api", may be anything.
      const own = new Map<string, Set<string>>();
      for (const { usageImports = [] } of pieces as readonly Pick<HookItem, "usageImports">[]) {
        for (const { from, names } of usageImports) {
          if (from.startsWith("./")) own.set(from, new Set([...(own.get(from) ?? []), ...names]));
        }
      }
      for (const [from, names] of own) {
        const lines = [...names].map((name) => `export declare const ${name}: any;\n`);
        writeFileSync(join(dir, `${from.slice(2)}.ts`), lines.join(""));
      }
      const compilerOptions = {
        strict: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        verbatimModuleSyntax: true,
        skipLibCheck: true,
        noEmit: true,
        target: "ES2022",
        lib: ["ES2022", "DOM", "DOM.Iterable"],
        module: "ESNext",
        moduleResolution: "bundler",
        jsx: "react-jsx",
        types: [],
        // The package's source, so no build is needed first.
        paths: {
          "glowyx-ui": [join(root, "packages/ui/src/index.ts")],
          "glowyx-ui/*": [join(root, "packages/ui/src/components/ui/*.tsx")],
          // Paths don't read a package's exports, and its "types" are for old versions of TypeScript.
          lexical: [join(root, "node_modules/lexical/dist/index.d.ts")],
          "@lexical/*": [join(root, "node_modules/@lexical/*/dist/index.d.ts")],
          "*": [join(root, "node_modules/@types/*"), join(root, "node_modules/*")],
        },
      };
      writeFileSync(join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions }));
      const tsc = join(root, "node_modules/typescript/bin/tsc");
      const { stdout, stderr } = spawnSync(process.execPath, [tsc, "-p", dir], {
        encoding: "utf8",
      });
      expect(stdout + stderr).toBe("");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    // TypeScript reads the whole library for it, which takes a busy computer more than a minute.
  }, 180_000);
});
