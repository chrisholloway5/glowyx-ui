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
});
