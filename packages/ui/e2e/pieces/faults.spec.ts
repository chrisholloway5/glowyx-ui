/** The checks themselves: each has to see what is wrong with the pages in faults/, and nothing else. */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import type { CheckName } from "../../../../apps/docs/src/content/item.ts";
import { checks } from "./checks.ts";
import { serverProblems } from "./server.ts";

const faults: Readonly<Record<string, RegExp>> = {
  "console-warning": /^warning: this was not expected$/,
  "console-second": /^error: only one at a time$/,
  "console-request": /^asks for https:\/\/example\.com\/portrait\.png/,
  "console-late": /^error: a late complaint$/,
  "console-same-id": /^warning: Glowyx UI: two things on this page have the id "opening-hours"/,
  "axe-bar": /^color-contrast: /,
  "axe-dark": /^in dark mode, color-contrast: /,
  "axe-target": /^target-size: /,
  "narrow-wide": /^at 320px, the page is \d+px wide in 320px: div "Wide" by \d+px$/,
  "narrow-cut": /^at 320px, div "Words that nobody gets to read" is cut off by div/,
  "narrow-spaced": /^at 320px, div "4006381333931" is cut off by div/,
  "narrow-halves": /^at 320px, div "42" is cut off by div/,
  "narrow-under": /^at 320px, div "42" is cut off by div/,
  "narrow-fading": /^at 320px, p "Two planks are new\." is cut off by div/,
  "narrow-lifting-card": /^at 320px, p "Everything in Starter.*" is cut off by section/,
  "narrow-lifting-row": /^at 320px, span "€420" is cut off by ul/,
  "large-text-height": /^div "Fits at first" is cut off by div/,
  "large-text-wide": /^the page is \d+px wide in 640px: div "Wide when text is large" by \d+px$/,
  "rtl-wide": /^the page is \d+px wide in 320px: div "Moves out on the left" by/,
  "rtl-carousel": /^p "Second story" is cut off by div/,
  "focus-hidden": /^button "Where am I\?" doesn't show its focus$/,
  "focus-clipped": /^button "Cut off" doesn't show its focus$/,
  "focus-same-colour": /^button "White on white" doesn't show its focus$/,
  "focus-forced": /^button "Only a shadow" doesn't show its focus in forced colours$/,
  "focus-pressed": /^button "Italic" doesn't show its focus$/,
  "focus-checked": /^input "Parcels" doesn't show its focus$/,
  "focus-row": /^button "Tuesday" doesn't show its focus$/,
  "focus-caret": /^textarea "Notes" doesn't show its focus$/,
  "focus-nameless": /^button takes focus and has no name$/,
  "reduced-motion-css": /^spin runs on div$/,
  "reduced-motion-script": /^div moves or changes by itself, at \d+,\d+ \(\d+ × \d+ px\)$/,
  "reduced-motion-carousel": /^div moves by itself \(transform\)$/,
  "reduced-motion-pictures":
    /^div "Holiday" moves or changes by itself, at \d+,\d+ \(80 × 80 px\)$/,
  "reduced-motion-typing":
    /^the words of p.* change more than once a second$|^body .* moves or changes by itself/,
  "forced-colors-bar": /^div can't be seen in forced colours$/,
  "forced-colors-track": /^span can't be seen in forced colours$/,
  "forced-colors-words": /^p "Words that go stay" can't be seen in forced colours$/,
  "wireframe-contrast": /^color-contrast: /,
  "marked-forgotten": /^i "unmarked" has inline-flex px-2, and neither/,
};

/** Pages with nothing wrong, so no check may say anything of them. */
const soundPages = [
  "sound",
  "sound-bar",
  "sound-carousel",
  "sound-command",
  "sound-cut-name",
  "sound-countdown",
  "sound-covered",
  "sound-fading",
  "sound-folded",
  "sound-going",
  "sound-halves",
  "sound-heading",
  "sound-inert",
  "sound-line-ends",
  "sound-loading",
  "sound-marquee",
  "sound-no-room",
  "sound-numbered",
  "sound-squeezed",
  "sound-ticker",
];

/** What server.ts says of the pages that a server and a browser don't agree on. */
const serverFaults: Readonly<Record<string, RegExp>> = {
  "server-random": /^faults server-random \(React 19, hydrating\): .*Hydration failed/,
  "server-visitor": /^faults server-visitor \(React 18, hydrating\): .*Text content does not match/,
  "server-today": /^faults server-today \(React 19, hydrating\): .*Hydration failed/,
  "server-layout-effect":
    /^faults server-layout-effect \(React 18, on the server\): .*useLayoutEffect/,
  "server-window": /^faults server-window \(React 19, on the server\): .*window is not defined/,
};

type Checked = keyof typeof checks;
const names = Object.keys(checks) as Checked[];
const page = (show: string) => ({ id: "faults", kind: "component" as const, show });

test("every check has a fault to see, and every fault a check", () => {
  const files = readdirSync(join(import.meta.dirname, "faults")).filter((name) =>
    name.endsWith(".tsx"),
  );
  expect(files.sort()).toEqual(
    [...soundPages, ...Object.keys({ ...faults, ...serverFaults })]
      .map((name) => `${name}.tsx`)
      .sort(),
  );
  const seen = names.filter((name) => Object.keys(faults).some((f) => f.startsWith(`${name}-`)));
  expect(seen).toEqual(names satisfies CheckName[]);
});

for (const [fault, problem] of Object.entries(faults)) {
  const name = names.find((name) => fault.startsWith(`${name}-`)) as Checked;
  test(`the check ${name} sees ${fault}`, async ({ page: tab }) => {
    const problems = await checks[name](tab, page(fault));
    expect(
      problems.filter((line) => problem.test(line)),
      `it says: ${problems.join(" | ") || "nothing"}`,
    ).not.toEqual([]);
  });
}

test("the check server sees what a server and a browser don't agree on, and nothing else", async () => {
  test.setTimeout(180_000);
  const problems = await serverProblems([...soundPages, ...Object.keys(serverFaults)].map(page));
  for (const [fault, problem] of Object.entries(serverFaults)) {
    expect(
      problems.filter((line) => problem.test(line)),
      fault,
    ).not.toEqual([]);
  }
  expect(problems.filter((line) => /^faults sound/.test(line))).toEqual([]);
});

for (const sound of soundPages) {
  for (const name of names) {
    test(`the check ${name} has nothing to say about ${sound}`, async ({ page: tab }) => {
      expect(await checks[name](tab, page(sound))).toEqual([]);
    });
  }
}
