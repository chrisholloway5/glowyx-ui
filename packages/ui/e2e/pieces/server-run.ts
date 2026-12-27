/**
 * One part of server.ts, in a process of its own: `render` without a browser's globals, `hydrate` with
 * jsdom's, or `compare`, which renders once more where and when the browser is. Reads its job from the file
 * it is given, and writes what it found back to it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { format } from "node:util";
import type * as hydrating from "./app/hydrate.ts";
import type * as rendering from "./app/render.ts";
import type { Shown } from "./list.ts";
import { writeInOtherWords } from "./other-words.ts";

export interface Page extends Shown {
  html?: string;
  problems: string[];
}

export interface Job {
  phase: "render" | "hydrate" | "compare";
  /** The module to run. */
  module: string;
  pages: Page[];
}

/** What jsdom has none of, as something that never happens. */
class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

/** Makes it a day later for this process, as when somebody reads a page that was made yesterday. */
function comeLater(): void {
  const day = 26 * 60 * 60 * 1000;
  const now = Date.now;
  const Clock = Date;
  globalThis.Date = new Proxy(Clock, {
    construct: (target, args) =>
      args.length === 0 ? new target(now() + day) : Reflect.construct(target, args),
    apply: () => new Clock(now() + day).toString(),
  });
  Clock.now = () => now() + day;
}

/** Makes this process a browser of somebody in another country, a day after the server sent the page. */
async function becomeBrowser(say: (text: string) => void): Promise<void> {
  // It brings no types.
  const { JSDOM } = (await import("jsdom" as string)) as {
    JSDOM: new (html: string, options: object) => { window: Window & typeof globalThis };
  };
  const { window } = new JSDOM("<!doctype html><html lang='en'><body></body></html>", {
    url: "http://localhost/",
    pretendToBeVisual: true,
  });
  const global = globalThis as unknown as Record<string, unknown>;
  const replaced =
    /^(Abort(Controller|Signal)|Event|EventTarget|CustomEvent|MessageEvent|FormData|File|Blob|navigator)$/;
  for (const key of Object.getOwnPropertyNames(window)) {
    if (key in global && !replaced.test(key)) continue;
    Object.defineProperty(global, key, {
      get: () => (window as unknown as Record<string, unknown>)[key],
      set: (value) => Object.defineProperty(global, key, { value, writable: true }),
      configurable: true,
    });
  }
  Object.assign(window, {
    ResizeObserver: Observer,
    IntersectionObserver: Observer,
    matchMedia: (media: string) =>
      Object.assign(new window.EventTarget(), { matches: false, media, onchange: null }),
  });
  Object.assign(global, { window: globalThis, self: globalThis });
  for (const key of ["ResizeObserver", "IntersectionObserver", "matchMedia"]) {
    global[key] = (window as unknown as Record<string, unknown>)[key];
  }
  for (const name of ["addEventListener", "removeEventListener", "dispatchEvent"] as const) {
    global[name] = window[name].bind(window);
  }
  // Node has them for its own Blob, and jsdom, whose Blob this now is, has none.
  let blobs = 0;
  URL.createObjectURL = () => `blob:http://localhost/${++blobs}`;
  URL.revokeObjectURL = () => {};
  window.Element.prototype.getAnimations ??= () => [];
  // Every browser has these, and jsdom, which lays nothing out, has none.
  for (const name of ["scroll", "scrollTo", "scrollBy", "scrollIntoView"] as const) {
    window.Element.prototype[name] ??= () => {};
  }
  window.HTMLCanvasElement.prototype.getContext = () => null;
  // It plays nothing, and says so each time. Here a film is one that hasn't come yet.
  Object.assign(window.HTMLMediaElement.prototype, {
    play: () => new Promise<void>(() => {}),
    pause: () => {},
    load: () => {},
  });
  // In a browser a video that comes with `muted` in its HTML is muted. React compares the two.
  const muted = Object.getOwnPropertyDescriptor(window.HTMLMediaElement.prototype, "muted");
  Object.defineProperty(window.HTMLMediaElement.prototype, "muted", {
    ...muted,
    get(this: HTMLMediaElement) {
      return muted?.get?.call(this) || this.defaultMuted;
    },
  });
  window.addEventListener("error", (event) => say(String(event.error ?? event.message)));

  comeLater();
  writeInOtherWords();
  // Whoever names no locale gets the visitor's.
  const elsewhere = <T extends object>(target: T) =>
    new Proxy(target, {
      construct: (target, [locales, ...rest]) =>
        Reflect.construct(target as never, [locales ?? "de-DE", ...rest]),
      apply: (target, self, [locales, ...rest]) =>
        Reflect.apply(target as never, self, [locales ?? "de-DE", ...rest]),
    });
  for (const name of [
    "NumberFormat",
    "DateTimeFormat",
    "RelativeTimeFormat",
    "ListFormat",
    "PluralRules",
    "Collator",
  ] as const) {
    Object.defineProperty(Intl, name, { value: elsewhere(Intl[name]), configurable: true });
  }
  Number.prototype.toLocaleString = elsewhere(Number.prototype.toLocaleString);
  for (const name of ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"] as const) {
    Date.prototype[name] = elsewhere(Date.prototype[name]);
  }
}

const [file = ""] = process.argv.slice(2);
const job = JSON.parse(readFileSync(file, "utf8")) as Job;
let page: Page | undefined;
/** The first line of a complaint is enough, with the lines in which React shows what differs. */
const say = (text: string) => {
  const lines = text.split("\n").map((line) => line.trim());
  const difference = lines.filter((line) => /^[+-] {2,}\S/.test(line)).slice(0, 4);
  const words = [lines[0]?.slice(0, 240), ...difference].join(" ").replace(/\s+/g, " ");
  if (!page?.problems.includes(words)) page?.problems.push(words);
};
for (const method of ["error", "warn", "log", "info", "debug"] as const) {
  console[method] = (...args: unknown[]) => say(format(...args));
}
process.on("uncaughtException", (error) => say(String(error)));
process.on("unhandledRejection", (error) => say(String(error)));

/** Where two texts part, with a little of what stands before it. */
function differenceOf(one: string, other: string): string {
  let at = 0;
  while (one[at] === other[at]) at++;
  const near = (text: string) => JSON.stringify(text.slice(Math.max(0, at - 60), at + 60));
  return `${near(one)} is ${near(other)}`;
}

if (job.phase === "hydrate") await becomeBrowser(say);
if (job.phase === "compare") comeLater();
const module = await import(pathToFileURL(job.module).href);
for (page of job.pages) {
  try {
    if (job.phase === "render") {
      page.html = await (module as typeof rendering).render(page.id, page.show);
    } else if (job.phase === "compare") {
      const html = await (module as typeof rendering).render(page.id, page.show);
      if (page.html !== undefined && html !== page.html) say(differenceOf(page.html, html));
    } else if (page.html !== undefined) {
      await (module as typeof hydrating).hydrate(page.id, page.show, page.html, (error) =>
        say(String(error)),
      );
    }
  } catch (error) {
    say(String(error));
  }
}
// React says once more that something went wrong, without saying what.
const echo = /An error occurred during hydration|There was an error while hydrating/;
for (const each of job.pages) {
  const causes = each.problems.filter((problem) => !echo.test(problem));
  if (causes.length > 0) each.problems = causes;
}
writeFileSync(file, JSON.stringify(job));
process.exit(0);
