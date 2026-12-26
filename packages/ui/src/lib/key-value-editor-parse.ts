/**
 * Reads what people paste into a Key Value Editor: a .env file, or a block of HTTP headers.
 * Kept free of "use client" so any module can import it.
 */

export interface ParsedPairs {
  /** In the order they were written. A name that is written twice counts once, with its last value. */
  pairs: { key: string; value: string }[];
  /** How many lines hold something that isn't a pair. Comments and empty lines aren't among them. */
  skipped: number;
}

/** Whether two names are the same one. For headers, capitals make no difference. */
export const nameKey = (name: string, isHeader: boolean) =>
  isHeader ? name.trim().toLowerCase() : name.trim();

function collect(isHeader: boolean) {
  const pairs = new Map<string, { key: string; value: string }>();
  let skipped = 0;
  return {
    add: (key: string, value: string) => {
      const id = nameKey(key, isHeader);
      pairs.set(id, { key: pairs.get(id)?.key ?? key, value });
    },
    skip: () => {
      skipped += 1;
    },
    done: (): ParsedPairs => ({ pairs: [...pairs.values()], skipped }),
  };
}

const escapes: Record<string, string> = { n: "\n", r: "\r" };

/** What a quoted value stands for. Only in double quotes a backslash means something. */
function unquote(text: string): string {
  const inside = text.slice(1, -1);
  if (text[0] !== '"') return inside;
  return inside.replace(/\\([nr"\\$])/g, (_, letter: string) => escapes[letter] ?? letter);
}

/** The name with an "=" behind it, and "export" before it as in a shell. */
const start = /[ \t]*(?:export[ \t]+)?([^\s=#'"`]+)[ \t]*=/y;
/** A value in quotes, over several lines too, with nothing but a comment behind it. */
const quoted = /[ \t]*("(?:\\[\s\S]|[^"\\])*"|'[^']*'|`[^`]*`)[ \t]*(?:#.*)?(?=\n|$)/y;
const restOfLine = /.*/y;

function match(pattern: RegExp, text: string, at: number) {
  pattern.lastIndex = at;
  return pattern.exec(text);
}

/** A .env file. A "#" begins a comment only behind a space, so that a password with one stays whole. */
export function parseEnv(source: string): ParsedPairs {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const found = collect(false);
  let at = 0;
  while (at < text.length) {
    const name = match(start, text, at);
    let next = at;
    if (name) {
      const from = at + name[0].length;
      const inQuotes = match(quoted, text, from);
      const line = match(restOfLine, text, from)?.[0] ?? "";
      const value = inQuotes ? unquote(inQuotes[1] ?? "") : line.replace(/\s#.*$/, "").trim();
      found.add(name[1] ?? "", value);
      next = from + (inQuotes?.[0] ?? line).length;
    } else {
      const line = match(restOfLine, text, at)?.[0] ?? "";
      if (/^\s*[^\s#]/.test(line)) found.skip();
      next = at + line.length;
    }
    at = next + 1;
  }
  return found.done();
}

/** Headers as a browser's tools copy them. A line that begins with a space goes on with the one above. */
export function parseHeaders(source: string): ParsedPairs {
  const found = collect(true);
  const lines = source.replace(/\r\n?/g, "\n").replace(/\n[ \t]+(?=\S)/g, " ");
  for (const line of lines.split("\n")) {
    // The characters that HTTP allows in a name.
    const [, key, value = ""] = /^\s*([\w!#$%&'*+.^`|~-]+)[ \t]*:(.*)$/.exec(line) ?? [];
    if (key) found.add(key, value.trim());
    else if (line.trim()) found.skip();
  }
  return found.done();
}
