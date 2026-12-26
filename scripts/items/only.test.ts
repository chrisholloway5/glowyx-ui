import { readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadPieces } from "../../packages/ui/e2e/pieces/list.ts";
import { repo } from "./load.ts";
import { onlyPieces, specsOf, unitTestsOf } from "./only.ts";

// ci.yml sets it for a pull request, and an undefined list means what it says.
beforeEach(() => {
  vi.stubEnv("ONLY_PIECES", undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("ONLY_PIECES", () => {
  it.each([undefined, "", " ", "all"])("is every piece when it is %j", (asked) => {
    expect(onlyPieces(asked)).toBeUndefined();
  });

  it("is no piece when it says none, and else the pieces it names", () => {
    expect([...(onlyPieces("none") ?? ["all"])]).toEqual([]);
    expect([...(onlyPieces(" button  dialog ") ?? [])]).toEqual(["button", "dialog"]);
  });

  // A list with a mistake would leave a piece out and say nothing.
  it.each(["buton", "button all", "none button"])("is refused when it is %j", (asked) => {
    expect(() => onlyPieces(asked)).toThrow("no piece is called");
  });
});

it("leaves the pages of these pieces, and all of them without a list", async () => {
  const [button, ...others] = await loadPieces(new Set(["button"]));
  expect(button?.item.id).toBe("button");
  expect(button?.pages.map(({ show }) => show)).toContain("variants");
  expect(others).toEqual([]);
  expect((await loadPieces(undefined)).length).toBeGreaterThan(400);
});

describe("the tests of some pieces", () => {
  const shared = specsOf(new Set());

  it("are their browser tests, and those that no piece has", () => {
    expect(specsOf(new Set(["button-group"])).filter((name) => !shared.includes(name))).toEqual([
      "button-group.spec.ts",
    ]);
    expect(shared).toContain("component-variables.spec.ts");
    expect(shared.length).toBeLessThan(10);
  });

  it("are their unit tests, and those that look at the whole library", () => {
    const always = unitTestsOf(new Set());
    expect(always).toEqual(
      expect.arrayContaining([
        "src/jsx.test.ts",
        // It compares the names of a folder's files with the barrel.
        "src/components/icons/state-icon-names.test.tsx",
        // Tests of a piece's own that read every component, or import from the barrel.
        "src/components/ui/theme-scope.test.tsx",
        "src/components/ui/select.test.tsx",
        "test/harness.test.tsx",
      ]),
    );
    expect(always.length).toBeLessThan(25);
    const added = unitTestsOf(new Set(["button", "use-part"])).filter(
      (path) => !always.includes(path),
    );
    expect(added.sort()).toEqual([
      "src/components/ui/button.test.tsx",
      "src/hooks/use-part.test.tsx",
    ]);
  });

  it("are together all there are", async () => {
    const every = new Set(
      readdirSync(join(repo, "apps/docs/src/content/items")).map((name) =>
        name.replace(/\.ts$/, ""),
      ),
    );
    const specs = readdirSync(join(repo, "packages/ui/e2e/items")).filter((name) =>
      name.endsWith(".spec.ts"),
    );
    expect(specsOf(every)).toEqual(specs);
    expect(unitTestsOf(every).length).toBeGreaterThan(800);
  });
});
