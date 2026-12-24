import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  encodeRemembered,
  type RememberedKey,
  readRemembered,
  rememberedScript,
} from "./remembered.js";

const NOW = new Date("2026-05-04T09:00:00Z").getTime();
const DAY = 86_400_000;

const cookie = (key: string, text: string) =>
  `${encodeURIComponent(key)}=${encodeURIComponent(text)}`;
const later = (ms: number) => vi.setSystemTime(NOW + ms);

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  sessionStorage.clear();
  // biome-ignore lint/suspicious/noDocumentCookie: what the script reads.
  document.cookie = "sale%3Bmay=; max-age=0";
  for (const { name } of [...document.documentElement.attributes]) {
    document.documentElement.removeAttribute(name);
  }
});

describe("readRemembered", () => {
  it("finds its cookie among others, with signs in the key", () => {
    const header = `a=1; ${cookie("x-width", "no")}; ${cookie("width; main", encodeRemembered(320, 2))}; b=2`;
    expect(readRemembered(header, "width; main", { version: "2" })).toBe(320);
    expect(readRemembered(header, "main")).toBeUndefined();
  });

  it.each([undefined, null, "", "width=%E0%A4%A", "width=300", "width={", "width=null"])(
    "gives nothing for %s",
    (header) => {
      expect(readRemembered(header, "width")).toBeUndefined();
    },
  );

  it("takes no other version", () => {
    const header = cookie("width", encodeRemembered(320, 2));
    expect(readRemembered(header, "width")).toBeUndefined();
    expect(readRemembered(header, "width", { version: 3 })).toBeUndefined();
  });

  it("counts for so many days, and no longer when the clock was set back", () => {
    const header = cookie("width", encodeRemembered(320, undefined));
    later(7 * DAY);
    expect(readRemembered(header, "width", { days: 7 })).toBe(320);
    later(7 * DAY + 1);
    expect(readRemembered(header, "width", { days: 7 })).toBeUndefined();
    expect(readRemembered(header, "width")).toBe(320);
    later(-3600);
    expect(readRemembered(header, "width", { days: 7 })).toBe(320);
    later(-30 * DAY);
    expect(readRemembered(header, "width", { days: 7 })).toBeUndefined();
  });

  it("gives what parse makes of it, and nothing when parse throws", () => {
    const header = cookie("width", encodeRemembered("320", undefined));
    expect(readRemembered(header, "width", { parse: Number })).toBe(320);
    const parse = () => {
      throw new Error("no");
    };
    expect(readRemembered(header, "width", { parse })).toBeUndefined();
  });
});

describe("rememberedScript", () => {
  const run = (keys: (string | RememberedKey)[]) => new Function(rememberedScript(keys))();
  const html = document.documentElement;

  it("marks html with each answer that counts", () => {
    localStorage.setItem("App.Panel", encodeRemembered(320, undefined));
    localStorage.setItem("view", encodeRemembered({ sort: "name" }, undefined));
    sessionStorage.setItem("tip", encodeRemembered(true, 2));
    // biome-ignore lint/suspicious/noDocumentCookie: what the script reads.
    document.cookie = cookie("sale;may", encodeRemembered("closed", undefined));
    run([
      "App.Panel",
      "view",
      "missing",
      { key: "tip", version: 2, store: "session" },
      { key: "sale;may", store: "cookie" },
    ]);
    expect(html).toHaveAttribute("data-remembered-app-panel", "320");
    expect(html).toHaveAttribute("data-remembered-view", "");
    expect(html).toHaveAttribute("data-remembered-tip", "true");
    expect(html).toHaveAttribute("data-remembered-sale-may", "closed");
    expect(html).not.toHaveAttribute("data-remembered-missing");
  });

  it("follows the version and the days", () => {
    localStorage.setItem("tip", encodeRemembered(true, 1));
    run([{ key: "tip", version: 2 }]);
    run(["tip"]);
    later(8 * DAY);
    run([{ key: "tip", version: 1, days: 7 }]);
    later(-8 * DAY);
    run([{ key: "tip", version: 1, days: 7 }]);
    expect(html).not.toHaveAttribute("data-remembered-tip");
    run([{ key: "tip", version: "1" }]);
    expect(html).toHaveAttribute("data-remembered-tip", "true");
  });

  it("goes on after what isn't ours, or a store that is closed", () => {
    localStorage.setItem("broken", "{");
    localStorage.setItem("tip", encodeRemembered(true, undefined));
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementationOnce(() => {
      throw new Error("denied");
    });
    run(["denied", "broken", "tip"]);
    get.mockRestore();
    expect(html).toHaveAttribute("data-remembered-tip", "true");
  });

  it("can't be ended by a key", () => {
    expect(rememberedScript(["</script><!--<script>"])).not.toMatch(/<[/!s]/);
  });
});
