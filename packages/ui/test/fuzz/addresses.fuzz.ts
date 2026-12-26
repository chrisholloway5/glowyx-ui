/** Links, the way back after signing in, names of form fields, and what a browser has stored. */
import * as fc from "fast-check";
import { expect } from "vitest";
import { formatMention, parseMentions } from "../../src/components/ui/mention-text.js";
import { cleanEmail, isEmail } from "../../src/lib/email-field-suggest.js";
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
  ..."/\\:?#@.%& \t\r\n[]a1",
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
reads("safeUrl", address, (text) => {
  const safe = safeUrl(text);
  if (!safe) return;
  const { href, external, host } = safe;
  const url = new URL(href, PAGE);
  expect(["http:", "https:", "mailto:"]).toContain(url.protocol);
  expect(url.username + url.password).toBe("");
  // What isn't called external stays on the site, or is a mail address.
  if (!external && url.protocol !== "mailto:") expect(url.origin).toBe("https://site.example");
  if (external) expect(url.host).toBe(host);
  // Reading it again says the same.
  expect(safeUrl(href)?.host).toBe(host);
});
holds(
  "safeUrl lets a picture come only from where it may",
  [textOf(address), fc.constantFrom("https://evil.example", "https://a", "http://localhost:8080")],
  (text, origin) => {
    const safe = safeUrl(text, { allow: [origin], relative: false });
    if (safe) expect(new URL(safe.href, PAGE).origin).toBe(origin);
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
