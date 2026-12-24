import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadFile } from "./download-file.js";

let blobs: Blob[];
let names: string[];
const revoke = vi.fn<(url: string) => void>();

beforeEach(() => {
  vi.useFakeTimers();
  blobs = [];
  names = [];
  // jsdom has neither.
  URL.createObjectURL = (blob) => {
    blobs.push(blob as Blob);
    return `blob:${blobs.length}`;
  };
  URL.revokeObjectURL = revoke;
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  revoke.mockReset();
  Reflect.deleteProperty(URL, "createObjectURL");
  Reflect.deleteProperty(URL, "revokeObjectURL");
});

const read = (blob: Blob | undefined) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsText(blob as Blob);
  });

/** The name and the type of what is saved. */
function saved(...args: Parameters<typeof downloadFile>) {
  downloadFile(...args);
  return { name: names.at(-1), type: blobs.at(-1)?.type };
}

describe("downloadFile", () => {
  it("takes the type from the name's ending", () => {
    expect(saved("a,b", "orders.csv").type).toBe("text/csv;charset=utf-8");
    expect(saved("<svg/>", "Plan.SVG").type).toBe("image/svg+xml");
    expect(saved("BEGIN", "visit.ics").type).toBe("text/calendar;charset=utf-8");
    expect(saved("x", "server.log").type).toBe("text/plain;charset=utf-8");
    expect(saved("x", "notes.constructor").type).toBe("text/plain;charset=utf-8");
    expect(saved({}, "backup").type).toBe("application/json");
    expect(saved("x", "orders.csv", { type: "text/x-own" }).type).toBe("text/x-own");
  });

  it("writes an object as JSON that people can read", async () => {
    vi.useRealTimers();
    downloadFile({ theme: "dark", sizes: [1] }, "settings.json");
    expect(await read(blobs[0])).toBe('{\n  "theme": "dark",\n  "sizes": [\n    1\n  ]\n}');
  });

  it("leaves a blob as it is, unless a type is given", () => {
    const picture = new Blob(["png"], { type: "image/png" });
    downloadFile(picture, "chart.png");
    expect(blobs[0]).toBe(picture);
    expect(saved(picture, "chart.bin", { type: "application/octet-stream" }).type).toBe(
      "application/octet-stream",
    );
    expect(blobs[1]?.size).toBe(3);
  });

  it("writes bytes as bytes, not as JSON", () => {
    expect(saved(new Uint8Array([1, 2, 3]), "font.woff2").type).toBe("application/octet-stream");
    downloadFile(new ArrayBuffer(5), "font.woff2");
    expect(blobs.map((blob) => blob.size)).toEqual([3, 5]);
  });

  it.each([
    ["Report 14:30.txt", "Report 14-30.txt"],
    ['a/b\\c<d>"e"|f?*.txt', "a-b-c-d--e--f--.txt"],
    ["line\nbreak.txt", "line-break.txt"],
    ["Überblick 日本.csv", "Überblick 日本.csv"],
    ["Notes. ", "Notes"],
    ["", "file"],
    ["  ", "file"],
    [".csv", "file.csv"],
    [".gitignore", ".gitignore"],
  ])("saves %j as %j", (name, expected) => {
    expect(saved("x", name).name).toBe(expected);
  });

  it("frees the address only after a minute", () => {
    downloadFile("x", "a.txt");
    vi.advanceTimersByTime(59_000);
    // Safari would save an empty file.
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_000);
    expect(revoke.mock.calls).toEqual([["blob:1"]]);
  });

  it("says what is wrong on a server", () => {
    vi.stubGlobal("document", undefined);
    expect(() => downloadFile("x", "a.txt")).toThrow("downloadFile needs a browser");
  });
});
