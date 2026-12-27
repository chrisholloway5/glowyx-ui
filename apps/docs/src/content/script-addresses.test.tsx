// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { type ComponentType, createElement, isValidElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  installObserverMocks,
  resetObserverMocks,
} from "../../../../packages/ui/test/observers.ts";

/**
 * No part leads to an address that runs a script (SECURITY.md). React 19 makes such an address harmless by
 * itself, and React 18 lets it through. The parts are found here, not listed: the elements of the library
 * in each example get such an address in place of every address that the example hands them, and for every
 * other one that their files declare. Then all is pressed. What comes to a link, a frame or a new page
 * counts, whatever drew it. How a part drops the address is up to it: see lib/script-address.ts.
 *
 * packages/ui/test/script-addresses.test.tsx says what a link that lost its address is then.
 */
type Props = Record<string, unknown>;
type Create = (type: unknown, props: Props, ...rest: unknown[]) => unknown;
type Source = { fileName?: string } | undefined;

const jsx = vi.hoisted(() => ({
  /** Changes what an element is made with, by the file that makes it. */
  hand: undefined as ((type: unknown, props: Props, file: string) => Props) | undefined,
  create: undefined as Create | undefined,
}));
vi.mock("react/jsx-dev-runtime", async (original) => {
  const real = await original<{ jsxDEV: Create }>();
  jsx.create = real.jsxDEV;
  const jsxDEV: Create = (type, props, key, isStatic, source, self) => {
    const file = (source as Source)?.fileName?.replaceAll("\\", "/") ?? "";
    return real.jsxDEV(type, jsx.hand?.(type, props, file) ?? props, key, isStatic, source, self);
  };
  return { ...real, jsxDEV };
});

const examples = import.meta.glob<{ default: ComponentType }>("../examples/*.tsx");
const texts = import.meta.glob<string>("../examples/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
});
const files = import.meta.glob<string>(
  ["../../../../packages/ui/src/**/*.{ts,tsx}", "!**/*.test.*"],
  { query: "?raw", import: "default", eager: true },
);
const sources = new Map(
  Object.entries(files).map(([path, text]) => [path.replace(/^.*\/ui\/src\//, ""), text]),
);

/** What a property is called that holds an address, or a function that makes one. */
const isAddressName = (name: string) =>
  !/^(?:(?:on|render)[A-Z]|xlink)/.test(name) &&
  /(?:href|url|src|link|address|site)(?:For|Of)?$/i.test(name);
/** What an address looks like, whatever its property is called. "#2563eb" is a colour. */
const isAddress = (text: string) =>
  /^(?:https?:|mailto:|tel:|blob:|\/[\w.]|\.\.?\/|\?\w|#(?![\da-f]{3,8}$)[\w-])/i.test(text);

/** The addresses that a file declares, and whether a function makes it. */
function declaredIn(path: string): [name: string, isMade: boolean][] {
  const text = sources.get(path) ?? "";
  const found = Array.from(
    text.matchAll(/^\s+(?:readonly )?(\w+)\??:\s([^;]*);/gm),
    ([, name = "", kind = ""]) => ({ name, kind, isMade: /=>\s*string\b/.test(kind) }),
  )
    .filter(({ kind, isMade }) => isMade || (/\bstring\b/.test(kind) && !kind.includes("=>")))
    .map(({ name, isMade }): [string, boolean] => [name, isMade]);
  // Those of a link, and those that it takes over from another part: `Pick<LoadMoreProps, "href">`.
  if (text.includes('<"a">')) found.push(["href", false]);
  for (const [, name = ""] of text.matchAll(/\| "(\w+)"|, "(\w+)"/g))
    found.push([name, /(?:For|Of)$/.test(name)]);
  return found.filter(([name]) => isAddressName(name));
}

/** The file of each part, and its addresses: also those of what it takes from lib/ and hooks/. */
const fileOf = new Map<string, string>();
const addressesOf = new Map<string, ReadonlyMap<string, boolean>>();
for (const [path, text] of sources) {
  if (!path.startsWith("components/")) continue;
  const shared = Array.from(text.matchAll(/from "(?:\.\.\/)+((?:lib|hooks)\/[^"]+)\.js"/g));
  const from = [...shared.flatMap(([, file]) => [`${file}.ts`, `${file}.tsx`]), path];
  const names = new Map(from.flatMap(declaredIn));
  for (const [, part = ""] of text.matchAll(/^export (?:const|function) ([A-Z]\w*)/gm)) {
    fileOf.set(part, path);
    addressesOf.set(part, names);
  }
}

/** The parts by what stands in an element's type. */
const parts = new Map<unknown, string>();

interface Hand {
  /** The parts that get all that they declare. Without it, every part gets another address where it had one. */
  fill?: readonly string[] | undefined;
  /** The parts that get a link in `render`. */
  link?: readonly string[] | undefined;
  /** Only the address in this place. */
  only?: string | undefined;
  /** Not the addresses in these. */
  without?: readonly string[] | undefined;
  addressOf: (place: string) => string;
}

/** A new page of these is asked for by the place's name. */
const safe = (place: string) => `https://guard.example/${place}`;
/** Browsers skip what stands before it, and line breaks and tabs within. */
const spelled = (place: string) => `\u0001 Java\nScr\tipt:${script(place)}`;
const plain = (place: string) => `javascript:${script(place)}`;
const script = (place: string) => `void(document.documentElement.dataset.ran="${place}")`;

/** Hands addresses to the parts of an example. Returns the places that got one. */
function handOut({ fill, link, only, without, addressOf }: Hand): Set<string> {
  const places = new Set<string>();
  // The same object again for the same: a part may ask whether its list is a new one.
  const known = new WeakMap<object, unknown>();
  const remember = <Made,>(from: object, make: () => Made): Made => {
    if (!known.has(from)) known.set(from, make());
    return known.get(from) as Made;
  };
  const put = (place: string, before: unknown) => {
    if ((only !== undefined && only !== place) || without?.includes(place)) return before;
    places.add(place);
    return addressOf(place);
  };
  /** All the addresses that a file declares, in place of those that are there. A picture may be a Blob. */
  const all = (names: ReadonlyMap<string, boolean>, place: string, before: Props) =>
    Object.fromEntries(
      Array.from(names).flatMap(([name, isMade]) => {
        const old = before[name];
        if (old && typeof old !== (isMade ? "function" : "string")) return [];
        const address = put(`${place}.${name}`, undefined);
        return address === undefined ? [] : [[name, isMade ? () => address : address]];
      }),
    );

  function given(value: unknown, place: string, name: string): unknown {
    if (typeof value === "string") {
      const isOne = name !== "id" && (isAddress(value) || (value !== "" && isAddressName(name)));
      return isOne ? put(place, value) : value;
    }
    if (typeof value === "function") {
      if (/^on[A-Z]|^ref$|Ref$/.test(name) || parts.has(value)) return value;
      return remember(value, () => {
        const make = value as (...args: unknown[]) => unknown;
        const other = (...args: unknown[]) => {
          const made = make(...args);
          return typeof made === "string" ? given(made, `${place}()`, name) : made;
        };
        return Object.assign(other, value);
      });
    }
    // The app's own link, where a part draws it in its own place. SECURITY.md leaves out the button of a
    // popup, whose link stays as the app wrote it.
    if (isValidElement<Props>(value)) {
      const { type, props } = value;
      const isDrawn = /render$/i.test(name) && !/Trigger\.render$/.test(place);
      if (!isDrawn || typeof type !== "string" || !props.href) return value;
      return jsx.create?.(type, { ...props, [OWN]: undefined, href: put(place, props.href) });
    }
    return within(value, (one, key) => given(one, key ? `${place}.${key}` : place, key ?? name));
  }

  function filled(value: unknown, names: ReadonlyMap<string, boolean>, place: string): unknown {
    if (typeof value === "function" || isValidElement(value)) return value;
    const made = within(value, (one, key) => filled(one, names, key ? `${place}.${key}` : place));
    if (made === value || Array.isArray(made)) return made;
    const own = made as Props;
    return remember(own, () => ({ ...own, ...all(names, place, own) }));
  }

  /** Changes what is in a list or a plain object. Anything else stays as it is. */
  function within(value: unknown, change: (one: unknown, key?: string) => unknown): unknown {
    if (Array.isArray(value)) return remember(value, () => value.map((one) => change(one)));
    const isPlain = value && Object.getPrototypeOf(value) === Object.prototype;
    if (!isPlain) return value;
    return remember(value, () =>
      Object.fromEntries(Object.entries(value).map(([key, one]) => [key, change(one, key)])),
    );
  }

  jsx.hand = (type, props, file) => {
    if (!/\/apps\/docs\/src\/(?:examples\/|content\/script-addresses\.test)/.test(file))
      return props;
    const part = parts.get(type);
    // A link of the app's own stays as it is, among the children of a part and beside it.
    if (part === undefined) return typeof type === "string" ? { ...props, [OWN]: "" } : props;
    if (link) {
      if (!link.includes(part)) return props;
      const href = put(`${part}.render`, undefined);
      return href === undefined ? props : { ...props, render: jsx.create?.("a", { href }) };
    }
    const names = addressesOf.get(part);
    if (fill && !(names && fill.includes(part))) return props;
    const own = Object.entries(props).map(([name, value]) => {
      const place = `${part}.${name}`;
      if (name === "children" && typeof value !== "function") return [name, value];
      return [name, fill && names ? filled(value, names, place) : given(value, place, name)];
    });
    return { ...Object.fromEntries(own), ...(fill && names && all(names, part, props)) };
  };
  return places;
}

/** Marks what an example draws itself. */
const OWN = "data-own-element";

/** What leads somewhere or opens a page, by the attribute that says where. `action` is the app's to choose. */
const LEADS: Readonly<Record<string, readonly string[]>> = {
  a: ["href"],
  area: ["href"],
  iframe: ["src", "srcdoc"],
  embed: ["src"],
  object: ["data"],
};
/** The same as browsers know it. */
const runs = (address: string) => /^[\0- ]*javascript:/i.test(address.replace(/[\t\n\r]/g, ""));

interface Seen {
  /** The places that got an address. */
  places: Set<string>;
  /** What leads to one of these. */
  led: string[];
  /** The places whose address came to the page, and those of a link among them. */
  arrived: Set<string>;
  links: Set<string>;
  failed?: unknown;
}

let writes: { element: Element; name: string; value: string }[] = [];
const { setAttribute } = Element.prototype;
const href = Object.getOwnPropertyDescriptor(HTMLAnchorElement.prototype, "href");

/** Draws it and presses everything twice, since the first press may open a menu. */
async function look(Example: ComponentType, hand: Hand): Promise<Seen> {
  writes = [];
  const opened: string[] = [];
  vi.stubGlobal("open", (address: unknown) => {
    opened.push(String(address));
    return null;
  });
  const { dataset } = document.documentElement;
  delete dataset.ran;
  const places = handOut(hand);
  let failed: unknown;
  try {
    // What the server sends can be pressed before the script is there.
    const page = document.createElement("template");
    page.innerHTML = renderToString(<Example />);
    for (const element of page.content.querySelectorAll(Object.keys(LEADS).join())) {
      for (const { name, value } of element.attributes) writes.push({ element, name, value });
    }
    render(<Example />);
    const pressed = new Set<Element>();
    for (let round = 0; round < 2; round++) {
      const buttons = document.querySelectorAll("button, a, [role=button], [role=combobox]");
      for (const button of Array.from(buttons)
        .filter((one) => !pressed.has(one))
        .slice(0, 25)) {
        pressed.add(button);
        act(() => void fireEvent.click(button));
      }
      await act(() => new Promise((done) => setTimeout(done, 0)));
    }
  } catch (error) {
    failed = error;
  }
  const led = writes
    .filter(({ element, name, value }) => {
      // In a drawing it may have its older name, which means nothing elsewhere.
      const isOlder = name === "xlink:href" && element.namespaceURI?.endsWith("/svg");
      const leads = LEADS[element.localName]?.includes(isOlder ? "href" : name.toLowerCase());
      return leads && !element.hasAttribute(OWN) && runs(value);
    })
    .map(({ element, name }) => {
      const slot = element.getAttribute("data-slot");
      return `<${element.localName} ${name}>${slot ? ` of ${slot}` : ""}`;
    });
  led.push(...opened.filter((address) => runs(address)).map(() => "a new window"));
  if (dataset.ran) led.push(`the page itself, from ${dataset.ran}`);
  const placesIn = (some: typeof writes) =>
    new Set(
      some.flatMap(({ value }) =>
        Array.from(
          value.matchAll(/guard\.example(?:\/|%2F)([\w.()]+)/g),
          ([, place = ""]) => place,
        ),
      ),
    );
  const arrived = placesIn(writes);
  const links = placesIn(writes.filter(({ element }) => element.localName === "a"));
  cleanup();
  jsx.hand = undefined;
  return { places, led: [...new Set(led)], arrived, links, failed };
}

/** With harmless addresses, but not where any address fails: what is called "site" may be a column's key. */
async function lookSafely(
  Example: ComponentType,
  given: Hand,
): Promise<{ hand: Hand; seen: Seen }> {
  const hand = { ...given, addressOf: safe };
  const seen = await look(Example, hand);
  if (!seen.failed) return { hand: given, seen };
  const without: string[] = [];
  for (const only of seen.places) {
    const { failed } = await look(Example, { ...hand, only });
    if (failed) without.push(only);
  }
  return { hand: { ...given, without }, seen: await look(Example, { ...hand, without }) };
}

/** The addresses that run, by the place that got them. */
async function leaks(Example: ComponentType, given: Hand): Promise<string[]> {
  let hand = given;
  let all = await look(Example, hand);
  if (all.failed) {
    ({ hand } = await lookSafely(Example, given));
    all = await look(Example, hand);
    if (all.failed) return [`It fails with an address that runs a script: ${all.failed}`];
  }
  if (all.led.length === 0) return [];
  const found: string[] = [];
  for (const only of all.places) {
    const { led } = await look(Example, { ...hand, only });
    if (led.length > 0) found.push(`${only} comes to ${led.join(" and to ")}`);
  }
  return found.length > 0 ? found : all.led;
}

const stay = (event: Event) => event.preventDefault();
/** Those of vitest, which calls the whole run failed. */
const rejected = process.listeners("unhandledRejection");
beforeAll(async () => {
  installObserverMocks();
  Element.prototype.scrollBy ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.setAttribute = function (name, value) {
    writes.push({ element: this, name, value: String(value) });
    setAttribute.call(this, name, value);
  };
  Object.defineProperty(HTMLAnchorElement.prototype, "href", {
    ...href,
    set(value: unknown) {
      writes.push({ element: this, name: "href", value: String(value) });
      href?.set?.call(this, value);
    },
  });
  // jsdom can't go to another page, and a script in an address does run.
  window.addEventListener("click", stay);
  // A press that needs more than jsdom has is no matter of this test.
  window.addEventListener("error", stay);
  process.removeAllListeners("unhandledRejection");
  process.on("unhandledRejection", () => {});
  for (const [name, value] of Object.entries(await import("glowyx-ui"))) {
    if (/^[A-Z]/.test(name)) parts.set(value, name);
  }
}, 300_000);
beforeEach(() => {
  for (const name of ["error", "warn"] as const) {
    vi.spyOn(console, name).mockImplementation(() => {});
  }
  // What jsdom lacks, and says so each time.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
  vi.stubGlobal("print", () => {});
  // It would answer during a later test, and nothing here is to leave this machine.
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("There is no network")));
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:https://example.com/1");
});
afterEach(() => {
  resetObserverMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
afterAll(() => {
  Element.prototype.setAttribute = setAttribute;
  if (href) Object.defineProperty(HTMLAnchorElement.prototype, "href", href);
  window.removeEventListener("click", stay);
  window.removeEventListener("error", stay);
  process.removeAllListeners("unhandledRejection");
  for (const listener of rejected) process.on("unhandledRejection", listener);
});

const usedIn = (text: string) =>
  new Set(Array.from(text.matchAll(/<([A-Z]\w*)/g), ([, name = ""]) => name));
/** For each part with an address, the two shortest examples that draw it. */
const fills = new Map<string, string[]>();
const shortest = Object.entries(texts).sort(([, a], [, b]) => a.length - b.length);
for (const [part, names] of addressesOf) {
  if (names.size === 0) continue;
  const its = shortest.filter(([, text]) => usedIn(text).has(part)).slice(0, 2);
  for (const [path] of its) fills.set(path, [...(fills.get(path) ?? []), part]);
}
const hasAddress = (text: string) =>
  Array.from(text.matchAll(/(from )?["'`]([^"'`\n]+)/g)).some(
    ([, isImport, inside = ""]) => !isImport && isAddress(inside),
  );
const cases = Object.entries(texts)
  .filter(([path, text]) => fills.has(path) || hasAddress(text))
  .map(([path]) => ({ id: path.replace(/^.*\/|\.tsx$/g, ""), path }));

/** The addresses that were seen in the page, by the file that declares them. */
const arrived = new Set<string>();
let looked = 0;

/** What no part may be. Made without JSX, or it would count as the example's own. */
const Open = ({ href, children }: { href: string; children: ReactNode }) =>
  createElement(
    "div",
    null,
    createElement("a", { href }),
    createElement("button", { type: "button", onClick: () => window.open(href) }),
    createElement("button", { type: "button", onClick: () => location.assign(href) }),
    children,
  );
const OpenExample = () => (
  <Open href="/notes">
    <a href="/own">Own</a>
  </Open>
);

const byHand = "Tried in packages/ui/test/script-addresses.test.tsx.";
/** What no example shows, and why nothing is missed. */
const unseen: Readonly<Record<string, string>> = {
  "components/ui/auth-parts.tsx changeHref": byHand,
  "components/ui/auth-parts.tsx href": byHand,
  "components/ui/auth-providers.tsx href": byHand,
  "components/ui/avatar-upload.tsx src": "A picture.",
  "components/ui/data-grid-editor.tsx url": "A kind of keyboard on a phone.",
  "components/ui/error-boundary.tsx homeHref": byHand,
  "components/ui/image.tsx fallbackSrc": "A picture.",
  "components/ui/institution-picker.tsx getHref": "Tried in institution-picker.test.tsx.",
  "components/ui/language-switcher.tsx hrefFor": byHand,
  "components/ui/link-preview.tsx site": "The name of a site.",
  "components/ui/parameter-list.tsx link": "The words of a link to the page itself.",
  "components/ui/question-list.tsx copyLink": "The words of a button.",
  "components/ui/record-picker.tsx getHref": "Tried in record-picker.test.tsx.",
  "components/ui/rich-text-editor.tsx link":
    "What the editor tells, once lib/rich-text-format.ts has looked at it.",
  "components/ui/sample-people.tsx src": "A picture.",
  "components/ui/structured-data.tsx address": "Data for search engines, which nobody can press.",
  "components/ui/structured-data.tsx href": "Data for search engines, which nobody can press.",
  "components/ui/structured-data.tsx site": "Data for search engines, which nobody can press.",
  "components/ui/video-player.tsx thumbnailsUrl": "A picture.",
};

describe("an address that runs a script", () => {
  it("is found in a part that lets it through, or this would find nothing", async () => {
    parts.set(Open, "Open");
    const where = "<a href> and to a new window and to the page itself, from Open.href";
    for (const addressOf of [spelled, plain]) {
      expect(await leaks(OpenExample, { addressOf })).toEqual([`Open.href comes to ${where}`]);
    }
    parts.delete(Open);
  });

  it.each(cases)(
    "$id leads to none",
    async ({ path }) => {
      const load = examples[path] as () => Promise<{ default: ComponentType }>;
      const { default: Example } = await load();
      const found: string[] = [];
      const fill = fills.get(path);
      if (hasAddress(texts[path] ?? "")) {
        for (const addressOf of [spelled, plain]) {
          found.push(...(await leaks(Example, { addressOf })));
        }
      }
      if (fill) {
        const { hand, seen } = await lookSafely(Example, { fill, addressOf: safe });
        for (const place of seen.arrived) {
          const [part = "", ...names] = place.split(".");
          arrived.add(`${fileOf.get(part)} ${names.at(-1)}`);
        }
        for (const addressOf of [spelled, plain]) {
          found.push(...(await leaks(Example, { ...hand, addressOf })));
        }
        // A link that has its own address may get one in `render` as well.
        const link = fill.filter((part) => seen.links.has(`${part}.href`));
        if (link.length > 0) found.push(...(await leaks(Example, { link, addressOf: spelled })));
      }
      looked++;
      expect([...new Set(found)], found.join("\n")).toEqual([]);
    },
    60_000,
  );

  it("was handed to each address that a part declares", (context) => {
    // With `-t` only some are looked at.
    if (looked < cases.length) context.skip();
    const missed = [...new Set(fileOf.values())].flatMap((file) =>
      Array.from(new Map(declaredIn(file)).keys(), (name) => `${file} ${name}`).filter(
        (one) => !arrived.has(one),
      ),
    );
    expect(missed.sort(), "No example shows where this leads: try it by hand").toEqual(
      Object.keys(unseen).sort(),
    );
  });
});

/** The files of the library with this in them, but for their comments. */
const having = (pattern: RegExp) =>
  Array.from(sources)
    .filter(([, text]) => pattern.test(text.replace(/\/\*[\s\S]*?\*\//g, "")))
    .map(([path]) => path)
    .sort();

/** These don't look at an address of theirs. */
const known: Readonly<Record<string, string>> = {
  "components/effects/dock.tsx": "It is a prop, at which hooks/use-render.ts looks.",
  "components/ui/add-to-calendar.tsx": "A Button draws the link, and looks at it.",
  "components/ui/cart.tsx": "A CartLineName draws the link, and looks at it.",
  "components/ui/footnotes.tsx": "A place on the page itself.",
  "components/ui/heading-anchor.tsx": "A place on the page itself.",
  "components/ui/message-form.tsx": "It begins with mailto:.",
  "components/ui/rich-text-editor.tsx": "lib/rich-text-format.ts looks at every link in the text.",
  "hooks/use-favicon.ts": "An icon.",
  "hooks/use-hash.ts": "The page itself, with another hash.",
  "hooks/use-leave-guard.ts": "Where a pressed link led, and only http: and https: are held.",
  "lib/download-file.ts": "A blob: that it has made.",
  "lib/load-web-font.ts": "A stylesheet.",
  "lib/log-viewer-line.tsx": "lib/parse-ansi.ts looks at it, where it reads it out of the text.",
  "lib/table-file.ts": "A blob: that it has made.",
};

// An example shows a part in few of its states, and few of the ways into a hook.
describe("the sources", () => {
  // A link in `render` would keep its address there. hooks/use-render.ts takes it out.
  it("take useRender from hooks/use-render.ts, but for decoration, a heading, a picture and a field", () => {
    const direct = having(
      /^import \{[^}]*(?<!type )\buseRender\b[^}]*\} from "@base-ui\/react\/use-render"/m,
    );
    const decoration = new Set(having(/^ +"aria-hidden": "?true"?,$/m));
    expect(direct.filter((path) => !decoration.has(path))).toEqual([
      "components/ui/accordion.tsx",
      "components/ui/image.tsx",
      "components/ui/input-group.tsx",
    ]);
  });

  it("look at an address before they draw a link to it, or go there", () => {
    const leads = new Set([
      ...having(/<(?:a|area|iframe|embed|object)\s(?:[^<>]|=>)*?\b(?:href|src|data)=\{/),
      ...having(/\blocation\.(?:assign|replace)\(|\.open\([^)]*"_blank"|\.href = /),
    ]);
    const looks = new Set(having(/\b(?:runsScript|safeUrl|linkTo|withoutScript)\(/));
    const others = [...leads].filter((path) => !looks.has(path));
    expect(others.sort()).toEqual(Object.keys(known));
  });
});
