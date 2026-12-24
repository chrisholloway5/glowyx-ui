import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const item = (...args: string[]) =>
  spawnSync(process.execPath, [join(import.meta.dirname, "run.ts"), ...args], { encoding: "utf8" });

describe("npm run item", () => {
  it("tells what the live panel of a piece shows, passes one that is complete, and ends with that", () => {
    const { status, stdout } = item("button", "--only", "files");
    expect(stdout).toMatch(
      /^button \(component, forms\)\n {2}live panel: usage, .+: switch, .+\n {2}ok {4}files +\d\.\ds\nPASS button in \d+s\n$/s,
    );
    expect(status).toBe(0);
  }, 60_000);

  it("fails for an id that no piece has, and for a step that isn't one", () => {
    expect(item("buton", "--only", "files")).toMatchObject({
      status: 1,
      stdout: expect.stringMatching(/no piece is called "buton"\nFAIL buton: files \(1 problem\)/),
    });
    expect(item("button", "--only", "looks")).toMatchObject({
      status: 1,
      stdout: expect.stringContaining("There is no step looks"),
    });
  }, 60_000);
});
