import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { copied, copiedFrom } from "./copied.ts";
import { readRepo, repoRoot } from "./repo.ts";

const barrel = readRepo("packages/ui/src/index.ts");
const names = [...barrel.matchAll(/export (?:type )?\{([^}]*)\}/g)].flatMap(([, list = ""]) =>
  list
    .split(",")
    .map((name) => name.trim().replace(/^type /, ""))
    .filter(Boolean),
);

describe("copied", () => {
  it("takes each name from the file that the CLI writes", () => {
    expect(copied('import { Button, Dialog, DialogContent } from "glowyx-ui";')).toBe(
      'import { Button } from "@/components/ui/button";\nimport { Dialog, DialogContent } from "@/components/ui/dialog";',
    );
    const from = (name: string) => copiedFrom(`import { ${name} } from "glowyx-ui";`);
    expect(from("buttonVariants")).toEqual(["@/lib/button-variants"]);
    expect(from("useReducedMotion")).toEqual(["@/hooks/use-reduced-motion"]);
    expect(from("Aurora, LineChart")).toEqual([
      "@/components/ui/aurora",
      "@/components/ui/line-chart",
    ]);
    expect(from("DirectionProvider")).toEqual(["@base-ui/react/direction-provider"]);
  });

  it("leaves types as types", () => {
    expect(copied('import type { ButtonProps } from "glowyx-ui";')).toBe(
      'import type { ButtonProps } from "@/components/ui/button";',
    );
    expect(copied('import { Button, type ButtonProps } from "glowyx-ui";')).toBe(
      'import { Button, type ButtonProps } from "@/components/ui/button";',
    );
  });

  it("reads an import from a piece's own path, and one over several lines", () => {
    expect(copied('import { Button } from "glowyx-ui/button";')).toBe(
      'import { Button } from "@/components/ui/button";',
    );
    expect(copied('import {\n  Button,\n  Card,\n} from "glowyx-ui";')).toBe(
      'import { Button } from "@/components/ui/button";\nimport { Card } from "@/components/ui/card";',
    );
  });

  it("finds a piece that isn't in the main entry by its own path", () => {
    const from = "@/components/ui/rich-text-editor";
    expect(copied('import { RichTextEditor } from "glowyx-ui/rich-text-editor";')).toBe(
      `import { RichTextEditor } from "${from}";`,
    );
    expect(copiedFrom('import { useRichText } from "glowyx-ui/rich-text-editor";')).toEqual([from]);
    expect(() => copied('import { Rich } from "glowyx-ui/rich-text-editor";')).toThrow(
      '"Rich" is not an export',
    );
  });

  it("leaves the rest of the code letter for letter", () => {
    const code =
      '"use client";\n\nimport { Button } from "glowyx-ui";\nimport { useState } from "react";\n\n// glowyx-ui\n';
    expect(copied(code)).toBe(code.replace("glowyx-ui", "@/components/ui/button"));
  });

  it("stops at a name that the package doesn't have", () => {
    expect(() => copied('import { Buton } from "glowyx-ui";')).toThrow(
      '"Buton" is not an export of packages/ui/src/index.ts',
    );
  });

  it("finds a file for every name that the package has", () => {
    expect(names.length).toBeGreaterThan(300);
    const homes = copiedFrom(`import { ${names.join(", ")} } from "glowyx-ui";`);
    const source = (home: string) =>
      home.startsWith("@base-ui/") ||
      [
        "components/ui",
        "components/charts",
        "components/effects",
        "components/icons",
        "hooks",
        "lib",
      ]
        .map((folder) =>
          home.replace(/^@\/(?:components\/ui|hooks|lib)/, `packages/ui/src/${folder}`),
        )
        .some((path) => [".ts", ".tsx"].some((end) => existsSync(join(repoRoot(), path + end))));
    expect(homes.filter((home) => !source(home))).toEqual([]);
  });
});
