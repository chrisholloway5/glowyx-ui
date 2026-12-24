import { describe, expect, it } from "vitest";
import { installedProblems } from "./installed.ts";

const client = '"use client";\n';

/**
 * The problems of an app with these files beside three that are right. Card and use-part are
 * listed as server-safe.
 */
function problems(files: Record<string, string | undefined> = {}): string[] {
  const installed = {
    "src/ui/a.tsx": `${client}import { useB } from "@/hooks/use-b";\nimport { c } from "@/lib/c";\n`,
    "src/hooks/use-b.ts": `${client}import { c } from "@/lib/c";\n`,
    "src/lib/c.ts": "export const c = 1;\n",
    ...files,
  };
  return installedProblems(new Map(Object.entries(installed)), [
    "dist/components/ui/card.js",
    "dist/hooks/use-part.js",
  ]);
}

describe("installedProblems", () => {
  it("passes a component, a hook and a lib file that import each other", () => {
    expect(problems()).toEqual([]);
  });

  it("fails a file that isn't there, once, and what imports it", () => {
    expect(problems({ "src/ui/a.tsx": undefined })).toEqual(["src/ui/a.tsx was not installed"]);
    expect(problems({ "src/hooks/use-b.ts": undefined })).toEqual([
      "src/ui/a.tsx imports @/hooks/use-b, which was not installed",
      "src/hooks/use-b.ts was not installed",
    ]);
  });

  it("fails an import that the CLI left as the registry wrote it", () => {
    const source = `${client}import { c } from "@/registry/glowyx/lib/c";\n`;
    expect(problems({ "src/ui/a.tsx": source })).toEqual([
      "src/ui/a.tsx still imports from @/registry/",
    ]);
  });

  it("fails an import of a file that no item brought", () => {
    expect(problems({ "src/ui/a.tsx": `${client}import { d } from "@/lib/d";\n` })).toEqual([
      "src/ui/a.tsx imports @/lib/d, which was not installed",
    ]);
    expect(
      problems({ "src/ui/a.tsx": `${client}import {\n  useD,\n} from '@/hooks/use-d';\n` }),
    ).toEqual(["src/ui/a.tsx imports @/hooks/use-d, which was not installed"]);
  });

  it('fails a lib file that starts with "use client"', () => {
    expect(problems({ "src/lib/c.ts": `${client}export const c = 1;\n` })).toEqual([
      'src/lib/c.ts must not start with "use client"',
    ]);
  });

  it('fails a server-safe file that starts with "use client"', () => {
    expect(
      problems({
        "src/ui/card.tsx": `${client}export {};\n`,
        "src/hooks/use-part.ts": `${client}export {};\n`,
      }),
    ).toEqual([
      'src/ui/card.tsx must not start with "use client"',
      'src/hooks/use-part.ts must not start with "use client"',
    ]);
    expect(
      problems({ "src/ui/card.tsx": "export {};\n", "src/hooks/use-part.ts": "export {};\n" }),
    ).toEqual([]);
  });

  it('fails any other component or hook without "use client"', () => {
    expect(
      problems({ "src/ui/a.tsx": "export {};\n", "src/hooks/use-b.ts": "export {};\n" }),
    ).toEqual([
      'src/ui/a.tsx must start with "use client"',
      'src/hooks/use-b.ts must start with "use client"',
    ]);
  });
});
