import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { loadLibrary } from "../items/library.ts";
import { entry, folderOf } from "../items/made-up.ts";
import { checkSizes } from "./size.ts";
import { limits } from "./size-budgets.ts";

let root: string | undefined;
afterEach(() => {
  if (root) rmSync(root, { recursive: true, force: true });
  root = undefined;
});

async function sizesOf(files: Record<string, string>, ids?: string[]) {
  root = folderOf(files);
  return checkSizes(await loadLibrary(root), ids);
}

/** About this many bytes that hardly shrink. */
const heavy = (bytes: number) =>
  Array.from({ length: Math.ceil(bytes / 64) }, (_, i) =>
    createHash("sha512").update(`${i}`).digest("base64"),
  )
    .join("")
    .slice(0, bytes * 1.3);

const button = "packages/ui/src/components/ui/button.tsx";
const beam = "packages/ui/src/components/effects/beam.tsx";

it("keeps every piece of this library within its limit", async () => {
  const { sizes, problems } = await checkSizes(await loadLibrary());
  expect(problems).toEqual([]);
  expect(sizes.length).toBeGreaterThan(60);
});

it("weighs a piece's own code: no comments, no types, and nothing of what it imports", async () => {
  const { sizes, problems } = await sizesOf({
    ...entry("component", "button"),
    [button]: `/* ${heavy(5000)} */
import { text } from "../../lib/text.js";
export interface ButtonProps { label: string }
export const Button = ({ label }: ButtonProps) => <button>{label + text}</button>;
`,
    ...entry("lib", "text"),
    "packages/ui/src/lib/text.ts": `export const text = "${heavy(2000)}";\n`,
  });
  expect(problems).toEqual([]);
  const [own, shared] = sizes.map((line) => Number(/: (\d+) B/.exec(line)?.[1]));
  expect(sizes[0]).toMatch(/^button: \d+ B gzipped of 3000$/);
  expect(own).toBeLessThan(250);
  expect(shared).toBeGreaterThan(1900);
});

it("names the file that is over the limit of its kind", async () => {
  const { problems } = await sizesOf({
    ...entry("effect", "beam"),
    [beam]: `export const Beam = () => "${heavy(4000)}";\n`,
  });
  expect(problems).toEqual([
    expect.stringMatching(
      new RegExp(`^${beam}: is \\d+ B gzipped, over its limit of ${limits.effect} B$`),
    ),
  ]);
});

it("takes the limit that a piece's entry gives a reason for", async () => {
  const files = { [beam]: `export const Beam = () => "${heavy(4000)}";\n` };
  const why = "It draws the whole sky.";
  const high = await sizesOf({
    ...files,
    ...entry("effect", "beam", { size: { limit: 5000, why } }),
  });
  expect(high.problems).toEqual([]);
  expect(high.sizes).toEqual([expect.stringMatching(/^beam: \d+ B gzipped of 5000$/)]);
});

it("refuses a limit of its own that changes nothing", async () => {
  const size = { limit: limits.effect, why: "To be safe." };
  const { problems } = await sizesOf({
    ...entry("effect", "beam", { size }),
    [beam]: "export const Beam = () => null;\n",
  });
  expect(problems).toEqual([
    "apps/docs/src/content/items/beam.ts: its size limit is no more than the 2500 B of every effect",
  ]);
});

it("weighs only the pieces it is asked for, and says which don't exist or have no code", async () => {
  const { sizes, problems } = await sizesOf(
    {
      ...entry("effect", "beam"),
      [beam]: "export const Beam = () => null;\n",
      ...entry("hook", "use-sky"),
      ...entry("font", "inter"),
      ...entry("hook", "use-other"),
      "packages/ui/src/hooks/use-other.ts": "export const useOther = () => 1;\n",
    },
    ["beam", "inter", "use-sky", "beem"],
  );
  expect(sizes).toEqual([
    expect.stringMatching(/^beam: /),
    "inter: a font, which the package doesn't hold as code",
  ]);
  expect(problems).toEqual([
    "apps/docs/src/content/items/use-sky.ts: has no file in packages/ui/src",
    "apps/docs/src/content/items/beem.ts: isn't there",
  ]);
});

it("prints problems to stdout and sizes to stderr", { timeout: 60_000 }, () => {
  const run = (...ids: string[]) =>
    spawnSync(process.execPath, ["--no-warnings", join(import.meta.dirname, "size.ts"), ...ids], {
      encoding: "utf8",
      env: {},
    });
  expect(run("button")).toMatchObject({
    status: 0,
    stdout: "",
    stderr: expect.stringMatching(/^button: \d+ B gzipped of 3000\n$/),
  });
  expect(run("buton")).toMatchObject({
    status: 1,
    stdout: "apps/docs/src/content/items/buton.ts: isn't there\n",
    stderr: "",
  });
});
