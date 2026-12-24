import { describe, expect, it } from "vitest";
import { acceptsFile, checkFiles } from "./file-rules.js";

const file = (name: string, type = "", size = 10, lastModified = 1) =>
  new File(["x".repeat(size)], name, { type, lastModified });

describe("acceptsFile", () => {
  it("takes everything without an accept, as the file dialog does", () => {
    for (const accept of [undefined, "", " , ", "*/*", "*", "csv"]) {
      expect(acceptsFile(file("notes.xyz"), accept), String(accept)).toBe(true);
    }
  });

  it("goes by the ending where the browser gives no type", () => {
    expect(acceptsFile(file("prices.csv"), ".csv")).toBe(true);
    expect(acceptsFile(file("PRICES.CSV"), " .Csv ")).toBe(true);
    expect(acceptsFile(file("backup.tar.gz"), ".tar.gz")).toBe(true);
    expect(acceptsFile(file("prices.csv.exe"), ".csv")).toBe(false);
    expect(acceptsFile(file("csv"), ".csv")).toBe(false);
  });

  it("knows the types that Windows leaves out or gets wrong", () => {
    expect(acceptsFile(file("prices.csv"), "text/csv")).toBe(true);
    expect(acceptsFile(file("prices.csv", "application/vnd.ms-excel"), "text/csv")).toBe(true);
    expect(acceptsFile(file("IMG_0001.HEIC"), "image/*")).toBe(true);
    expect(acceptsFile(file("readme.md"), "text/markdown")).toBe(true);
    expect(acceptsFile(file("readme.md"), "image/*")).toBe(false);
    expect(acceptsFile(file("constructor.constructor"), "image/*")).toBe(false);
  });

  it("matches types, kinds of types and lists of both", () => {
    const accept = "image/*, .pdf,TEXT/PLAIN";
    expect(acceptsFile(file("a.webp", "image/webp"), accept)).toBe(true);
    expect(acceptsFile(file("a.pdf"), accept)).toBe(true);
    expect(acceptsFile(file("a.txt", "text/plain;charset=utf-8"), accept)).toBe(true);
    expect(acceptsFile(file("a.html", "text/html"), accept)).toBe(false);
    expect(acceptsFile(file("a.bin", "imagelike/webp"), accept)).toBe(false);
    expect(acceptsFile(file("a.jpg", "image/jpeg"), "image/jpg")).toBe(true);
  });
});

describe("checkFiles", () => {
  const problems = (result: ReturnType<typeof checkFiles>) =>
    result.refused.map(({ file: { name }, problem }) => [name, problem]);

  it("takes everything but empty files without rules", () => {
    const files = [file("a.txt"), file("b", "", 0)];
    const result = checkFiles(files);
    expect(result.accepted).toEqual([files[0]]);
    expect(problems(result)).toEqual([["b", "too-small"]]);
    expect(checkFiles(files, { minSize: 0 }).refused).toEqual([]);
    expect(checkFiles([])).toEqual({ accepted: [], refused: [] });
  });

  it("refuses a dropped folder, which comes as a file without a size", () => {
    expect(problems(checkFiles([file("Holiday", "", 0)], { maxSize: 100 }))).toEqual([
      ["Holiday", "too-small"],
    ]);
  });

  it("says what is wrong with each, the type before the size", () => {
    const result = checkFiles(
      [file("a.png", "image/png", 5), file("b.pdf", "", 50), file("c.png", "image/png", 11)],
      { accept: "image/*", maxSize: 10, minSize: 2 },
    );
    expect(result.accepted.map(({ name }) => name)).toEqual(["a.png"]);
    expect(problems(result)).toEqual([
      ["b.pdf", "type"],
      ["c.png", "too-large"],
    ]);
    expect(checkFiles([file("a", "", 10)], { maxSize: 10, minSize: 10 }).refused).toEqual([]);
  });

  it("keeps the first ones when there are too many, and a refused one takes no place", () => {
    const files = [file("a", "", 0), file("b"), file("c"), file("d")];
    const result = checkFiles(files, { maxFiles: 2 });
    expect(result.accepted).toEqual([files[1], files[2]]);
    expect(problems(result)).toEqual([
      ["a", "too-small"],
      ["d", "too-many"],
    ]);
  });

  it("counts the files that are there already", () => {
    const current = [file("a"), { name: "on-the-server.pdf", size: 10 }];
    const result = checkFiles([file("b"), file("c")], { maxFiles: 3, current });
    expect(result.accepted.map(({ name }) => name)).toEqual(["b"]);
    expect(problems(result)).toEqual([["c", "too-many"]]);
  });

  it("names a file that is there already a duplicate, also within one drop", () => {
    const current = [file("a"), { name: "d", size: 10 }];
    const files = [
      file("a"),
      file("a", "", 10, 2),
      file("a", "", 11),
      file("b"),
      file("b"),
      file("d"),
    ];
    const result = checkFiles(files, { current, maxFiles: 6 });
    // Of "d" nobody knows when it was changed, so it may be a newer one.
    expect(result.accepted).toEqual([files[1], files[2], files[3], files[5]]);
    expect(problems(result)).toEqual([
      ["a", "duplicate"],
      ["b", "duplicate"],
    ]);
  });

  it("reads the list that an input gives", () => {
    const list = { 0: file("a"), length: 1 } as unknown as FileList;
    expect(checkFiles(list).accepted).toHaveLength(1);
  });
});
