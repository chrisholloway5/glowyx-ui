/** The checks themselves: each has to see what is wrong with the pages in faults/, and nothing else. */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import type { CheckName } from "../../../../apps/docs/src/content/item.ts";
import { checks } from "./checks.ts";

const faults: Readonly<Record<string, RegExp>> = {
  "console-warning": /^warning: this was not expected$/,
  "console-second": /^error: only one at a time$/,
  "console-request": /^asks for https:\/\/example\.com\/portrait\.png/,
  "axe-dark": /^in dark mode, color-contrast: /,
  "axe-target": /^target-size: /,
  "narrow-wide": /^at 320px, the page is \d+px wide in 320px: div "Wide" by \d+px$/,
  "narrow-cut": /^at 320px, div "Words that nobody gets to read" is cut off by div/,
  "large-text-height": /^div "Fits at first" is cut off by div/,
  "rtl-wide": /^the page is \d+px wide in 320px: div "Moves out on the left" by/,
  "focus-hidden": /^button "Where am I\?" doesn't show its focus$/,
  "focus-nameless": /^button takes focus and has no name$/,
  "reduced-motion-css": /^spin runs on div$/,
  "reduced-motion-script": /^the picture changes though nobody touches the page$/,
  "forced-colors-bar": /^div can't be seen in forced colours$/,
  "forced-colors-track": /^span can't be seen in forced colours$/,
  "wireframe-contrast": /^color-contrast: /,
  "marked-forgotten": /^i "unmarked" has inline-flex px-2, and neither/,
};

type Checked = keyof typeof checks;
const names = Object.keys(checks) as Checked[];
const page = (show: string) => ({ id: "faults", kind: "component" as const, show });

test("every check has a fault to see, and every fault a check", () => {
  const files = readdirSync(join(import.meta.dirname, "faults")).filter((name) =>
    name.endsWith(".tsx"),
  );
  expect(files.sort()).toEqual(
    ["sound", ...Object.keys(faults)].map((name) => `${name}.tsx`).sort(),
  );
  const seen = names.filter((name) => Object.keys(faults).some((f) => f.startsWith(`${name}-`)));
  expect(seen).toEqual(names satisfies CheckName[]);
});

for (const [fault, problem] of Object.entries(faults)) {
  const name = names.find((name) => fault.startsWith(`${name}-`)) as Checked;
  test(`the check ${name} sees ${fault}`, async ({ page: tab }) => {
    const problems = await checks[name](tab, page(fault));
    expect(problems.filter((line) => problem.test(line))).not.toEqual([]);
  });
}

for (const name of names) {
  test(`the check ${name} has nothing to say about a sound page`, async ({ page: tab }) => {
    expect(await checks[name](tab, page("sound"))).toEqual([]);
  });
}
