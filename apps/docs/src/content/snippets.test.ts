import { describe, expect, it } from "vitest";
import { importStatement } from "./snippets";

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
