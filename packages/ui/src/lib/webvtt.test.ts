import { describe, expect, it } from "vitest";
import { type MediaCue, parseVtt, thumbnailAt } from "./webvtt.js";

const cue = (text: string) => parseVtt(`WEBVTT\n\n00:01.000 --> 00:02.000\n${text}`)[0];

describe("parseVtt", () => {
  it("reads a file with notes, styles, regions, settings and hours", () => {
    const file = [
      "\uFEFFWEBVTT - The harbour",
      "Kind: captions",
      "",
      "STYLE",
      "::cue { color: gold }",
      "",
      "REGION",
      "id:low",
      "",
      "NOTE 00:09.000 is where the boat leaves",
      "",
      "intro",
      "00:01.250 --> 00:04.000 align:start line:85%",
      "The harbour wakes",
      "before the town does.",
      "",
      "NOTE",
      "old",
      "00:05.000 --> 00:06.000",
      "Left out by its writer.",
      "",
      "01:02:03.004 --> 01:02:04.000",
      "An hour later.",
      "",
    ].join("\r\n");
    expect(parseVtt(file)).toEqual([
      { id: "intro", start: 1.25, end: 4, text: "The harbour wakes\nbefore the town does." },
      { id: "cue-2", start: 3723.004, end: 3724, text: "An hour later." },
    ]);
  });

  it("leaves out a broken cue and keeps the rest", () => {
    const file = `WEBVTT

00:01.000 --> soon
Broken

00:03.000 --> 00:02.000
Ends before it starts

00:75.000 --> 00:80.000
No such second

00:04.000 --> 00:05.000

00:06.000 --> 00:07.000
Whole`;
    expect(parseVtt(file).map(({ text }) => text)).toEqual(["Whole"]);
  });

  it("begins a cue at an arrow when the empty line is missing", () => {
    const file = "WEBVTT\n00:01.000 --> 00:02.000\nOne\n00:02.000 --> 00:03.000\nTwo";
    expect(parseVtt(file).map(({ text }) => text)).toEqual(["One", "Two"]);
  });

  it("sorts by start and keeps the file's order for the same start", () => {
    const file =
      "WEBVTT\n\n00:05.000 --> 00:06.000\nLate\n\n00:01.000 --> 00:03.000\nA\n\n00:01.000 --> 00:02.000\nB";
    expect(parseVtt(file).map(({ text }) => text)).toEqual(["A", "B", "Late"]);
  });

  it("gives each cue an id of its own", () => {
    const one = "1\n00:01.000 --> 00:02.000\nHello\n\n";
    const ids = parseVtt(`WEBVTT\n\n${one}${one}cue-2\n00:01.000 --> 00:02.000\nHello`).map(
      ({ id }) => id,
    );
    expect(new Set(ids).size).toBe(3);
    expect(ids[0]).toBe("1");
  });

  it("finds the speaker", () => {
    expect(cue("<v.loud Jo &amp; Al>Cast off!</v>")).toMatchObject({
      speaker: "Jo & Al",
      text: "Cast off!",
    });
    expect(cue("<v Jo>Cast</v> <v Jo>off</v>")).toMatchObject({ speaker: "Jo", text: "Cast off" });
  });

  it("names several speakers in the text", () => {
    const both = cue("<v Jo>Cast off!</v>\n<v Al>Not yet.</v>");
    expect(both?.speaker).toBeUndefined();
    expect(both?.text).toBe("Jo: Cast off!\nAl: Not yet.");
  });

  it("drops tags, and leaves what only looks like one", () => {
    expect(cue("<i>So</i> <c.gold>it</c> <00:01.500>goes")?.text).toBe("So it goes");
    expect(cue("3 < 4, I <3 boats & more")?.text).toBe("3 < 4, I <3 boats & more");
  });

  it("gives markup that was written as text back as text", () => {
    expect(cue("&lt;b&gt; &amp;lt; &#39;&#x41;&#0;&#x110000;")?.text).toBe(
      "<b> &lt; 'A\uFFFD\uFFFD",
    );
  });

  it("leaves a name that is no character as it is", () => {
    expect(cue("&constructor; &toString; &nobody;")?.text).toBe(
      "&constructor; &toString; &nobody;",
    );
  });

  it("takes an SRT file too", () => {
    expect(parseVtt("1\r\n00:00:01,000 --> 00:00:02,500\r\nHello\r\n")).toEqual([
      { id: "1", start: 1, end: 2.5, text: "Hello" },
    ]);
  });

  it("has nothing to say about nothing", () => {
    expect(parseVtt("")).toEqual([]);
    expect(parseVtt("WEBVTT")).toEqual([]);
  });

  it("takes nothing but spaces for no name", () => {
    expect(cue("<v  >Hello <v Ada>world")).toMatchObject({ speaker: "Ada", text: "Hello world" });
  });

  it("is done at once with a long row of spaces in a name that never ends", () => {
    const began = performance.now();
    expect(cue(`Hello <v${" ".repeat(100_000)}`)?.text).toBe("Hello <v");
    expect(performance.now() - began).toBeLessThan(1000);
  });
});

describe("thumbnailAt", () => {
  const at = (start: number, text: string): MediaCue => ({
    id: `${start}`,
    start,
    end: start + 5,
    text,
  });
  const cues = [at(0, "sheet.jpg#xywh=0,0,160,90"), at(5, "sheet.jpg#xywh=160,0,160,90")];
  cues.push(at(20, "end.jpg"), at(30, "sheet.jpg#xywh=percent:0,0,50,50"));

  it("gives the right part for a time", () => {
    const base = "https://example.com/film/previews.vtt?v=2";
    const src = "https://example.com/film/sheet.jpg";
    expect(thumbnailAt(cues, 4.9, base)).toEqual({ src, x: 0, y: 0, width: 160, height: 90 });
    expect(thumbnailAt(cues, 5, base)).toEqual({ src, x: 160, y: 0, width: 160, height: 90 });
  });

  it("has none before, between and after the cues", () => {
    for (const time of [-1, 10, 19, 99, Number.NaN]) {
      expect(thumbnailAt(cues, time)).toBeUndefined();
    }
    expect(thumbnailAt([], 0)).toBeUndefined();
  });

  it("gives a whole picture without a size, and none for a part it can't read", () => {
    expect(thumbnailAt(cues, 21)).toEqual({ src: "end.jpg", x: 0, y: 0 });
    expect(thumbnailAt(cues, 31)).toBeUndefined();
  });

  it("takes a file whose own address is a path", () => {
    const src = (base: string, text = "a.jpg") => thumbnailAt([at(0, text)], 0, base)?.src;
    expect(src("/film/previews.vtt?at=a/b")).toBe("/film/a.jpg");
    expect(src("../previews.vtt")).toBe("../a.jpg");
    expect(src("/film/previews.vtt", "/pictures/a.jpg")).toBe("/pictures/a.jpg");
    expect(src("/film/previews.vtt", "https://example.com/a.jpg")).toBe(
      "https://example.com/a.jpg",
    );
    expect(src("data:text/vtt,WEBVTT")).toBeUndefined();
  });
});
