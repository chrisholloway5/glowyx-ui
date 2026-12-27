/** Certificates, pasted recovery words, entries of a domain, and what differs between two values. */
import * as fc from "fast-check";
import { expect } from "vitest";
import { matchKey, readCertificate } from "../../src/lib/certificate-field-read.js";
import { defaultLabels, hintOf, namesOf } from "../../src/lib/domain-records-words.js";
import { diffObjects, writeEntry } from "../../src/lib/object-diff-math.js";
import { offersFor, plainWord, wordsOf } from "../../src/lib/recovery-phrase-field-words.js";
import { ecCertificate, pem, rsaCertificate, rsaKey } from "../certificates.js";
import { holds, reads, textOf, wholeText } from "./fuzz.js";

const bytesOf = (text: string) => {
  const body = text.replace(/-----[^-]+-----|\s/g, "");
  return Uint8Array.from(atob(body), (sign) => sign.charCodeAt(0));
};

/** A real certificate with some bytes changed, and perhaps cut. */
const broken = fc
  .tuple(
    fc.constantFrom(rsaCertificate, ecCertificate, rsaKey),
    fc.array(fc.tuple(fc.nat(1500), fc.nat(255)), { maxLength: 6 }),
    fc.option(fc.nat(1500)),
  )
  .map(([from, changes, end]) => {
    const bytes = bytesOf(from);
    for (const [at, byte] of changes) bytes[at % bytes.length] = byte;
    const label = from === rsaKey ? "PRIVATE KEY" : "CERTIFICATE";
    return pem([...bytes.slice(0, end ?? bytes.length)], label);
  });

const signs = [
  ..."-\n\r \tA=",
  "-----BEGIN CERTIFICATE-----",
  "-----END CERTIFICATE-----",
  "-----BEGIN PRIVATE KEY-----",
  "MIIB",
];

holds(
  "a certificate gives its facts or a reason",
  [fc.oneof(broken, textOf(signs), wholeText())],
  (text) => {
    const read = readCertificate(text);
    if ("error" in read) return;
    for (const day of [read.from, read.to]) {
      // A page writes these, and an impossible moment would take it down.
      if (day !== undefined) expect(new Date(day).getTime()).not.toBeNaN();
    }
    expect(read.names.join("")).not.toMatch(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u);
  },
);

reads("readCertificate", signs, readCertificate);
reads("matchKey", signs, (text) => [matchKey(rsaCertificate, text), matchKey(text, rsaKey)]);

holds("a broken key or certificate is compared all the same", [broken], (text) => {
  // Only an RSA key can fit an RSA certificate, whatever is broken in it.
  expect(["differs", "unknown"]).toContain(matchKey(ecCertificate, text));
  matchKey(text, rsaKey);
});

const list = ["apple", "caf\u00e9", "zebra"];
const known = new Map(list.map((word) => [plainWord(word), word]));

holds("pasted words have no blanks and lose nothing twice", [wholeText()], (text) => {
  const words = wordsOf(text);
  for (const word of words) expect(word).toMatch(/^\S+$/);
  expect(wordsOf(words.join(" "))).toEqual(words);
});

const typed = ["app", "aple", "1. ", "\u0301", "\u200b", '"', ",", " ", "\n"];
reads("wordsOf", typed, wordsOf);
reads("offersFor", typed, (text) => offersFor(text, known));

const host = textOf([..."aA-_.@ *", "example.com", ".example.com", "Example.COM."]);

holds("a name stands under its domain once", [host], (name) => {
  const { whole, short } = namesOf(name, "example.com");
  expect(whole.toLowerCase().endsWith("example.com")).toBe(true);
  expect(namesOf(whole, "example.com")).toEqual({ whole, short });
  hintOf(
    { id: "a", type: "TXT", name, value: name, status: "wrong", found: [name], foundAt: name },
    "example.com",
    defaultLabels,
  );
});

const value = fc.anything({
  withDate: true,
  withMap: true,
  withSet: true,
  withBigInt: true,
  withNullPrototype: true,
  withSparseArray: true,
  withTypedArray: true,
  maxDepth: 4,
});

holds("a value doesn't differ from itself or from its copy", [value], (one) => {
  expect(diffObjects(one, one)).toEqual([]);
  expect(diffObjects(one, structuredClone(one))).toEqual([]);
});

holds("each change of two values can be written", [value, value], (before, after) => {
  for (const entry of diffObjects(before, after, { listKey: "id" })) {
    if (entry.kind === "moved") continue;
    const texts = writeEntry(entry, { before, after }, { listKey: "id" });
    // Two texts that are alike would hide what has changed.
    if (entry.kind === "changed") expect(texts.after).not.toBe(texts.before);
  }
});

holds(
  "nothing that is hidden is written",
  [fc.object({ values: [fc.nat()], maxDepth: 3 }), fc.object({ values: [fc.nat()], maxDepth: 3 })],
  (one, other) => {
    const mark = "never-shown";
    const before = { ...one, a: { [mark]: mark, secret: { [mark]: 1 } } };
    const after = { ...other, b: [{ secret: mark }], a: { secret: { [mark]: 2 } } };
    const how = { hidden: (path: string[]) => path.at(-1) === "secret" || path.at(-1) === mark };
    for (const entry of diffObjects(before, after, how)) {
      const texts = writeEntry(entry, { before, after }, how);
      if (entry.path.at(-1) === "secret") expect(entry.path).toEqual(["a", "secret"]);
      else if (entry.path.at(-1) !== mark) {
        expect(texts.before.replaceAll(`"${mark}": •••`, "")).not.toContain(mark);
        expect(texts.after.replaceAll(`"${mark}": •••`, "")).not.toContain(mark);
      }
    }
  },
);
