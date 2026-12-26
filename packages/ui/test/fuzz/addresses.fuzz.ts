/** Links, the way back after signing in, names of form fields, and what a browser has stored. */
import * as fc from "fast-check";
import { expect } from "vitest";
import { formatMention, parseMentions } from "../../src/components/ui/mention-text.js";
import {
  cleanEmail,
  emailDomains,
  isEmail,
  suggestEmail,
} from "../../src/lib/email-field-suggest.js";
import {
  errorsFromIssues,
  type FormDataObject,
  type FormDataValue,
  fieldName,
  readFormData,
} from "../../src/lib/form-data.js";
import { safeReturnPath, withReturnPath } from "../../src/lib/safe-return-path.js";
import { safeUrl, sourceHost } from "../../src/lib/safe-url.js";
import { allowedValues, parseSettings } from "../../src/lib/theme-script.js";
import { themeSettings } from "../../src/lib/theme-settings.js";
import { holds, reads, textOf, wholeText } from "./fuzz.js";

const address = [
  ..."/\\:?#@.%& \t\r\n[]a1\u0001\u007f",
  ...[
    "http:",
    "https:",
    "HTTPS:",
    "javascript:",
    "java\nscript:",
    "data:",
    "vbscript:",
    "//",
    "\\\\",
  ],
  ...[
    "%2F",
    "%5c",
    "%252f",
    "..",
    "/./",
    "xn--",
    "mailto:",
    "%00",
    "%09",
    "é",
    "а",
    "。",
    "／",
    "\u0001",
  ],
  ...["evil.example", "localhost", "user:pass@", "[::1]", ":8080", "\u00ad", "\u200b", "next="],
];
/** The page somebody is on, which an address without a host is read from. */
const PAGE = "https://site.example/a/b?c#d";
const hasControl = (text: string) => [...text].some((sign) => sign < " " || sign === "\u007f");
/** What holds for all that safeUrl lets through, and what it has to let through. */
function checkUrl(text: string) {
  const safe = safeUrl(text);
  const read = URL.canParse(text) && !hasControl(text) ? new URL(text) : undefined;
  if (read && /^https?:$/.test(read.protocol) && !read.username && !read.password)
    expect(safe?.href).toBe(read.href);
  if (!safe) return;
  const { href, external, host } = safe;
  const url = new URL(href, PAGE);
  expect(["http:", "https:", "mailto:"]).toContain(url.protocol);
  expect(url.username + url.password).toBe("");
  // What isn't called external stays on the site, or is a mail address.
  if (!external && url.protocol !== "mailto:") expect(url.origin).toBe("https://site.example");
  if (external) expect(url.host).toBe(host);
  expect(hasControl(href)).toBe(false);
  // Reading it again says the same.
  expect(safeUrl(href)?.host).toBe(host);
  // Not even when a list asks for them.
  const asked = safeUrl(text, { schemes: ["javascript", "VBScript:", "data"] });
  if (asked) expect(new URL(asked.href, PAGE).protocol).toMatch(/^(?:https|data):$/);
}
reads("safeUrl", address, checkUrl);
/** An address with all its parts, the usual and the unusual ones. */
const link = fc
  .tuple(
    fc.constantFrom("https:", "HTTP:", " https:", "", "java\nscript:", "mailto:", "data:"),
    fc.constantFrom("//", "/", "\\\\", "/\\", "", "///"),
    fc.constantFrom("", "", "me@", ":secret@", "me:secret@", "@"),
    fc.constantFrom("a.example", "evil.example", "localhost", "[::1]", "xn--a", "а.example"),
    fc.constantFrom("", "", ":8080", ":443", ":99999"),
    fc.constantFrom("", "/", "/b?c=@#d", "\\b", "/b:c@d", " "),
  )
  .map((parts) => parts.join(""));
holds("safeUrl reads an address by its parts", [link], checkUrl);
holds(
  "safeUrl lets a picture come from where it may, and from nowhere else",
  [
    fc.oneof(link, textOf(address)),
    fc.constantFrom("https://a.example", "https://evil.example/", "http://localhost:8080"),
  ],
  (text, origin) => {
    const safe = safeUrl(text, { relative: false });
    const isThere = safe !== null && new URL(safe.href).origin === new URL(origin).origin;
    expect(safeUrl(text, { allow: [origin], relative: false })).toEqual(isThere ? safe : null);
    // More than an origin would let in more than it says, so it lets in nothing.
    for (const more of ["/a", "?b", "#c"])
      expect(safeUrl(text, { allow: [new URL(more, origin).href], relative: false })).toBeNull();
  },
);
reads("sourceHost", address, (text) => {
  const host = sourceHost(text);
  if (host) expect(new URL(`https://${host}`).host).not.toBe("");
});
reads("safeReturnPath", address, (text) => {
  // Most texts are no path at all, so each is tried as one too.
  for (const input of [text, `/${text}`]) {
    let path = safeReturnPath(input);
    expect(path.startsWith("/")).toBe(true);
    // Also for a server or a proxy that decodes it first, once or more.
    for (let layer = 0; layer < 4; layer++) {
      expect(new URL(path, PAGE).origin).toBe("https://site.example");
      path = path.replace(/%([0-7][\da-f])/gi, (_, code: string) =>
        String.fromCharCode(Number.parseInt(code, 16)),
      );
    }
    expect(safeReturnPath(safeReturnPath(input))).toBe(safeReturnPath(input));
  }
});
const segment = fc.constantFrom(
  "orders",
  "a-b",
  "42",
  "logins",
  "settings",
  "x.html",
  "~me",
  "%20",
);
holds(
  "safeReturnPath gives back a path of the site as it is",
  [
    fc.array(segment, { maxLength: 4 }),
    fc.constantFrom("", "?page=2", "?next=https://a.example", "?a=%2F%2Fb&c"),
    fc.constantFrom("", "#top", "#//a"),
  ],
  (segments, search, hash) => {
    const path = `/${segments.join("/")}${search}${hash}`;
    expect(safeReturnPath(path, { fallback: "no" })).toBe(path);
    if (path === "/") return;
    const next = encodeURIComponent(path).replace(/%20/g, "+").replace(/~/g, "%7E");
    expect(withReturnPath("/sign-in", path)).toBe(`/sign-in?next=${next}`);
    // From there on to signing up, the way back goes along.
    expect(withReturnPath("/sign-up#top", `/sign-in?next=${next}`)).toBe(
      `/sign-up?next=${next}#top`,
    );
  },
);
holds(
  "withReturnPath adds a way back that safeReturnPath takes",
  [textOf(address), fc.constantFrom("/sign-in", "/sign-up?plan=pro#top", "https://id.example/in")],
  (text, link) => {
    const before = new URL(link, PAGE);
    const after = new URL(withReturnPath(link, `/${text}`), PAGE);
    const next = after.searchParams.get("next");
    if (next !== null) expect(safeReturnPath(next, { fallback: "no" })).toBe(next);
    after.searchParams.delete("next");
    expect(after.href).toBe(before.href);
  },
);

const names = [
  ..."[].0a-",
  ...["guests", "[0]", "[1]", "[]", "[name]", ".name", "__proto__", "constructor", "prototype"],
  ...["[__proto__]", "[99999999999999]", "toString", "[-1]", "[ ]", "é"],
];
/** What all objects share. Nothing that is sent may reach it. */
const shared = () => [
  Object.getOwnPropertyNames(Object.prototype).length,
  Object.getOwnPropertyNames(Array.prototype).length,
  Object.getOwnPropertyNames(Object).length,
];
const clean = shared();
reads("readFormData", names, (text) => {
  const data = new FormData();
  for (const name of [text, ...text.split("a"), `${text}[0]`, `${text}.name`])
    data.append(name, "1");
  const options = { arrays: [text], numbers: [`${text}.name`], booleans: [`${text}[]`] };
  const read = readFormData(data, options);
  expect(Object.getPrototypeOf(read)).toBe(Object.prototype);
  expect(shared()).toEqual(clean);
  errorsFromIssues([{ message: "Too short", path: [text, 0, "__proto__"] }], { data });
  expect(shared()).toEqual(clean);
});

const key = fc
  .stringMatching(/^[a-z][\w.-]{0,8}$/)
  .filter((name) => !["constructor", "prototype"].includes(name));
/** What a form can send: texts in groups and lists. */
const { value: sent } = fc.letrec<{ value: FormDataValue; group: FormDataObject }>((tie) => ({
  value: fc.oneof(
    { depthSize: "small", withCrossShrink: true },
    wholeText(6),
    tie("group"),
    fc.array(tie("group"), { minLength: 1, maxLength: 3 }),
    fc.array(wholeText(6), { minLength: 1, maxLength: 3 }),
  ),
  group: fc.dictionary(key, tie("value"), { minKeys: 1, maxKeys: 4 }),
}));
/** The fields of a value, each with the name that a form gives it. */
function* fieldsOf(value: unknown, path: (string | number)[]): Generator<[string, string]> {
  if (typeof value === "string") yield [fieldName(path), value];
  else if (Array.isArray(value))
    for (const [i, each] of value.entries()) yield* fieldsOf(each, [...path, i]);
  else
    for (const [name, each] of Object.entries(value as object))
      yield* fieldsOf(each, [...path, name]);
}
holds(
  "readFormData puts back together what fieldName took apart",
  [
    fc.dictionary(
      key.filter((name) => !name.includes(".")),
      sent,
      { maxKeys: 5 },
    ),
  ],
  (value) => {
    const data = new URLSearchParams();
    for (const [name, text] of fieldsOf(value, [])) data.append(name, text);
    expect(readFormData(data)).toEqual(value);
  },
);

reads(
  "cleanEmail",
  [..."<>@. %a1", "mailto:", "MAILTO:", "%40", "?subject=", "Ada <", "\t"],
  (text) => {
    isEmail(cleanEmail(text));
  },
);
reads("suggestEmail", [..."ada@@.,cmoil ", "gmail", "yahoo", "gmx", "com", "@web"], (text) => {
  const meant = suggestEmail(text);
  if (meant === null) return;
  // The name in front of the @ is the person's own business, and one suggestion is enough.
  expect(meant.slice(0, meant.indexOf("@"))).toBe(cleanEmail(text).split("@")[0]);
  expect(emailDomains).toContain(meant.slice(meant.indexOf("@") + 1));
  expect(suggestEmail(meant)).toBeNull();
});
holds(
  "suggestEmail knows a provider in spite of a slip",
  [
    fc.constantFrom(...emailDomains.filter((domain) => domain.indexOf(".") > 4)),
    fc.nat(),
    fc.constantFrom("drop", "double", "swap", "another"),
    fc.constantFrom(..."qxz"),
  ],
  (domain, any, slip, other) => {
    // The first letter is seldom wrong, and with another one it may be somebody else's name.
    const at = 1 + (any % (domain.indexOf(".") - 2));
    const [before, letter = "", next = "", after] = [
      domain.slice(0, at),
      domain[at],
      domain[at + 1],
      domain.slice(at + 2),
    ];
    const typed = { drop: "", double: letter + letter, swap: next + letter, another: other }[slip];
    const written = before + typed + (slip === "swap" ? "" : next) + after;
    expect(suggestEmail(`ada@${written}`)).toBe(written === domain ? null : `ada@${domain}`);
  },
);
const mention = [..."@#[]()\\a \n", "@[", "](", "user:1", "\\]", "\\\\"];
reads("parseMentions", mention, (text) => {
  const parts = parseMentions(text);
  const back = parts.map((part) => (typeof part === "string" ? part : formatMention(part)));
  // A backslash that nothing needed is all that may be gone.
  expect(back.join("").replaceAll("\\", "")).toBe(text.replaceAll("\\", ""));
});
holds(
  "parseMentions reads whatever formatMention writes",
  [fc.array(fc.tuple(wholeText(6), textOf(mention, 8), textOf(mention, 8)), { maxLength: 4 })],
  (all) => {
    fc.pre(all.every(([, , id]) => id !== ""));
    const mentions = all.map(([, label, id]) => ({ trigger: "@", label, id }));
    const plain = all.map(([text]) => text.replaceAll("@", ""));
    const text = mentions.map((each, i) => (plain[i] ?? "") + formatMention(each)).join("");
    expect(parseMentions(text).filter((part) => typeof part !== "string")).toEqual(mentions);
  },
);

const stored = [
  ...'{}[]:,"\\ a1',
  ...Object.keys(themeSettings).map((name) => `"${name}":`),
  ...["true", "false", "null", '"high"', '"theme":', '"theme-rose"', '"__proto__":', '"large"'],
];
reads("parseSettings", stored, (text) => {
  const allowed = allowedValues({ allowed: { theme: ["theme-rose"] } });
  for (const [name, value] of Object.entries(parseSettings(`{${text}}`, allowed)))
    expect(allowed[name]).toContain(value);
  parseSettings(text, allowed);
});
