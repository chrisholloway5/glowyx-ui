import { expect, it } from "vitest";
import { loadItems } from "../../items/load.ts";
import { findPanel, panelOf } from "./scene.ts";

/** The address of a file on this very site, where a piece asks for a picture, a film or a sound. */
const OWN_FILE = /\b(?:src|poster|thumbnail)(?:=|: )"\/(?!\/)[^"]*"/g;

it("draws the usage where that has more to change than the first example", () => {
  expect(panelOf("button")?.scene).toBe("usage");
});

it("draws no scene with a file that the site hasn't got", async () => {
  const asking = (await loadItems()).flatMap((item) => {
    // What a comment says about the reader's own files is no request.
    const code =
      findPanel(item)?.read.code.replaceAll(/^\s*(?:\{?\/\*\*?|\/\/|\*) .*$/gm, "") ?? "";
    const files = code.match(OWN_FILE);
    return files ? [`${item.id}: ${files.join(" ")}`] : [];
  });
  // Draw the picture in apps/docs/src/playgrounds/<id>.tsx, which the panel then shows.
  expect(asking).toEqual([]);
});

it("has no Pause of its own beside the one that the piece shows, or where `paused` isn't about motion", () => {
  expect(findPanel("aurora")?.moves).toEqual({ part: "Aurora", how: "always" });
  expect(findPanel("live-chart")?.moves).toEqual({ how: "always" });
  expect(findPanel("prompt-queue")?.moves).toBeUndefined();
});

it("offers to play again only what plays by itself", () => {
  const movesOf = (id: string) => findPanel(id)?.moves?.how;
  expect(["split-text", "count-up", "animated-list"].map(movesOf)).toEqual([
    "once",
    "once",
    "once",
  ]);
  expect(["flip-card", "hover-fill", "expanding-card"].map(movesOf)).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
});
