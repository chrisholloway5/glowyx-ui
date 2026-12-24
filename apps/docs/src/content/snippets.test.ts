import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { componentDocs } from "./components";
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
  return inline || named || /\buse[A-Z]\w*\(/.test(code);
}

describe("usageSnippet", () => {
  const tooltip = componentDocs.find((doc) => doc.slug === "tooltip");
  const button = componentDocs.find((doc) => doc.slug === "button");

  it("imports what the tooltip usage renders, right after the glowyx-ui import", () => {
    if (!tooltip) throw new Error("no tooltip entry");
    const code = usageSnippet(tooltip);
    expect(code).toContain('import { Plus } from "lucide-react";');
    expect(
      code.startsWith(`${importStatement(tooltip.imports, "glowyx-ui")}\nimport { Plus }`),
    ).toBe(true);
    expect(code).toContain(`\n\n${tooltip.usage}`);
  });

  it("renders an entry without usageImports as before", () => {
    if (!button) throw new Error("no button entry");
    expect(button.usageImports).toBeUndefined();
    expect(usageSnippet(button)).toBe(
      `${importStatement(button.imports, "glowyx-ui")}\n\n${button.usage}`,
    );
  });

  it('starts with "use client" on exactly the pages whose code a server component can\'t render', () => {
    for (const doc of componentDocs) {
      expect(usageSnippet(doc).startsWith('"use client";\n\nimport {'), doc.slug).toBe(
        needsClient(doc.usage),
      );
    }
    expect(componentDocs.filter((doc) => doc.clientUsage).map((doc) => doc.slug)).toEqual(
      expect.arrayContaining(["combobox", "toast"]),
    );
  });

  // Vite's template for React and TypeScript turns the two unused rules on, and its build runs tsc first.
  it("compiles in a new Vite app, on every page", () => {
    const root = join(import.meta.dirname, "..", "..", "..", "..");
    const dir = mkdtempSync(join(tmpdir(), "glowyx-usages-"));
    try {
      for (const doc of componentDocs)
        writeFileSync(join(dir, `${doc.slug}.tsx`), usageSnippet(doc));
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
  }, 60_000);
});
