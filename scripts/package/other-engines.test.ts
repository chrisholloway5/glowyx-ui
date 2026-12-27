import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const repo = join(import.meta.dirname, "..", "..");
const files = ["packages/ui/src", "apps/docs/src/examples", "apps/docs/src/blocks"]
  .flatMap((root) =>
    readdirSync(join(repo, root), { recursive: true, encoding: "utf8" })
      .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
      .map((name) => join(root, name)),
  )
  .map((file) => ({ file, text: readFileSync(join(repo, file), "utf8") }));

describe("what Safari and Firefox need to be told", () => {
  // Tailwind writes both ways in one line, `translate: var(--tw-translate-x) var(--tw-translate-y)`. In a starting
  // style Safari doesn't know the value that a variable has by itself, and leaves the line out: it fades in and
  // doesn't move.
  it("both ways of what comes from beside its place, or Safari only fades it in", () => {
    const found = files.flatMap(({ file, text }) =>
      text
        .split("\n")
        .filter((line) => {
          if (!line.includes("starting:")) return false;
          const says = (way: string) => new RegExp(`starting:-?translate-${way}`).test(line);
          return (says("x-[^0]") && !says("y-")) || (says("y-[^0]") && !says("x-"));
        })
        .map((line) => `${file}: ${line.trim()}`),
    );
    expect(found).toEqual([]);
  });

  // Firefox gives the focus to every video, also to one without controls: a stop without a name where no key does
  // anything, and one for each person in a call.
  it("that a video without controls is no stop for Tab", () => {
    // Up to the end of the tag, whose attributes may hold a "=>".
    const tag = /^\s*(?:\w+=\{)?<video\b(?:.*\/>|[\s\S]*?\n\s*\/?>)/gm;
    const videos = files
      .filter(({ text }) => text.includes("<video"))
      .flatMap(({ file, text }) => Array.from(text.matchAll(tag), ([video]) => ({ file, video })));
    expect(videos.length).toBeGreaterThan(5);
    const isStop = (video: string) =>
      !/\bcontrols\b/.test(video) && !video.includes("tabIndex={-1}");
    expect(videos.filter(({ video }) => isStop(video)).map(({ file }) => file)).toEqual([]);
  });
});
