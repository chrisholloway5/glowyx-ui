/**
 * Node and each browser bring a copy of their own of what is known about the languages, and it changes
 * from year to year: "Thursday, 1 January" and "Thursday 1 January", "2:30 PM" with another space, "Sep"
 * and "Sept", "1’234" and "1'234", the digits of Arabic. So a browser may read a page that it would have
 * written in other words.
 */

interface Part {
  type: string;
  value: string;
}

const LETTERS = /\p{L}/u;

/** The last letter of each word is a capital, or none where it was one. */
const words = (text: string): string =>
  text.replace(/\p{L}(?!\p{L})/gu, (letter) => {
    const capital = letter.toUpperCase();
    return capital === letter ? letter.toLowerCase() : capital;
  });

/** Those of Arabic, so that a place is found where an example shows no more than "4". */
const digits = (text: string): string =>
  text.replace(/[0-9]/g, (digit) => String.fromCharCode(0x660 + Number(digit)));

/** Between two parts: another comma, another space. What has neither, such as "/" or ":", is the same. */
const between = (text: string): string =>
  words(text)
    .replaceAll(",", ";")
    .replace(/\s/g, (space) => (space === "\u202f" ? "\u00a0" : "\u202f"));

/**
 * The text is as long as it was: a chart leaves room for its longest number, and has
 * a line less where that is longer.
 */
function otherwise<P extends Part>(part: P): P {
  const { type, value } = part;
  if (type === "literal") return { ...part, value: between(value) };
  if (type === "group") return { ...part, value: value === "’" ? "'" : "’" };
  if (type === "percentSign") return { ...part, value: "٪" };
  if (type === "currency" && !LETTERS.test(value)) return { ...part, value: "¤" };
  // What was put into a list is the app's own.
  return type === "element" ? part : { ...part, value: words(value) };
}

/** Those that were made with `numberingSystem: "latn"`: whoever asks for that reckons with the digits. */
const inLatin = new WeakSet<object>();

function noteLatin(name: "DateTimeFormat" | "NumberFormat"): void {
  const note = (format: object, [locale, options]: unknown[]) => {
    const asked = (options as Intl.NumberFormatOptions | undefined)?.numberingSystem;
    if (asked === "latn" || String(locale).includes("-nu-latn")) inLatin.add(format);
    return format;
  };
  const intl = Intl as unknown as Record<string, new (...args: unknown[]) => object>;
  intl[name] = new Proxy(Intl[name] as unknown as new (...args: unknown[]) => object, {
    construct: (made, args, target) => note(Reflect.construct(made, args, target), args),
    apply: (made, self, args) => note(Reflect.apply(made as never, self, args), args),
  });
  const proto = Intl[name].prototype as { resolvedOptions: () => { numberingSystem: string } };
  const original = proto.resolvedOptions;
  proto.resolvedOptions = function () {
    const options = original.call(this);
    if (options.numberingSystem !== "latn" || inLatin.has(this)) return options;
    return { ...options, numberingSystem: "arab" };
  };
}

const textOf = (parts: readonly Part[]) => parts.map(({ value }) => value).join("");

/** Makes every Intl of this process write what it can in other words, as one of another year does. */
export function writeInOtherWords(): void {
  type Parts = (this: object, ...args: unknown[]) => Part[];
  /** `text` writes in one piece what `parts` gives in several. */
  const replace = (made: { prototype: object }, text: string, parts: string) => {
    const proto = made.prototype as Record<string, unknown>;
    // Not `proto[text]`: that would ask the prototype itself for a text.
    const isGetter = Object.getOwnPropertyDescriptor(proto, text)?.get !== undefined;
    const original = proto[parts] as Parts;
    const change: Parts = function (...args) {
      const parts = original.apply(this, args);
      const other = parts.map(otherwise);
      if (inLatin.has(this)) return other;
      return other.map((part) =>
        part.type === "element" ? part : { ...part, value: digits(part.value) },
      );
    };
    const write = function (this: object, ...args: unknown[]) {
      return textOf(change.apply(this, args));
    };
    Object.defineProperty(proto, parts, { value: change, configurable: true, writable: true });
    Object.defineProperty(proto, text, {
      configurable: true,
      // `format` of a date and of a number is bound to its formatter, and can be handed on alone.
      ...(isGetter
        ? {
            get(this: object) {
              return write.bind(this);
            },
          }
        : { value: write, writable: true }),
    });
  };
  noteLatin("DateTimeFormat");
  noteLatin("NumberFormat");
  replace(Intl.DateTimeFormat, "format", "formatToParts");
  replace(Intl.DateTimeFormat, "formatRange", "formatRangeToParts");
  replace(Intl.NumberFormat, "format", "formatToParts");
  replace(Intl.NumberFormat, "formatRange", "formatRangeToParts");
  replace(Intl.RelativeTimeFormat, "format", "formatToParts");
  replace(Intl.ListFormat, "format", "formatToParts");

  const nameOf = Intl.DisplayNames.prototype.of;
  Intl.DisplayNames.prototype.of = function (code) {
    const name = nameOf.call(this, code);
    // What it has no name for comes back as it is.
    return name === undefined || name === code ? name : words(name);
  };

  type Write = (...args: unknown[]) => string;
  for (const [proto, names] of [
    [Number.prototype, ["toLocaleString"]],
    [Date.prototype, ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"]],
  ] as const) {
    for (const name of names) {
      const own = proto as unknown as Record<string, Write>;
      const original = own[name] as Write;
      own[name] = function (this: unknown, ...args) {
        return digits(between(original.apply(this, args)));
      };
    }
  }
}
