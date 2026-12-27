import type { LogEntry } from "glowyx-ui";

/** A line of a log, with what else it says. */
export type LogSearchEntry = LogEntry & { values?: Readonly<Record<string, unknown>> | undefined };

/** What a search line asks for. A server reads it with the same function as the page. */
export interface LogQuery {
  /** Texts to look for. */
  words: string[];
  /** Texts that may not be there. */
  without: string[];
  fields: { field: string; value: string; not: boolean }[];
}

// A minus, a name with its colon, and a value: in quotes, or up to the next space. "http://" is no name.
const term =
  /(-?)(?:([\p{L}_@][\p{L}\p{N}_.@/-]*):(?!\/\/))?(?:"((?:\\[\s\S]|[^"\\])*)("|\\?$)|([^\s"]+))/gu;

interface Part {
  field: string | undefined;
  value: string;
  not: boolean;
  /** As it stands in the line, with the quote closed that somebody forgot. */
  written: string;
}

const partsOf = (text: string): Part[] =>
  [...text.matchAll(term)].map(([all, minus, field, quoted, end, plain = ""]) => {
    if (quoted === undefined) {
      // A minus by itself is a word.
      const isAlone = field === undefined && plain === "";
      return { field, value: isAlone ? all : plain, not: minus === "-" && !isAlone, written: all };
    }
    const value = quoted.replace(/\\([\s\S])/g, "$1");
    const written = end === '"' ? all : `${end ? all.slice(0, -1) : all}"`;
    return { field, value, not: minus === "-", written };
  });

/** `level:error -service:"old api" timeout` in its parts. */
export function parseLogQuery(text: string): LogQuery {
  const query: LogQuery = { words: [], without: [], fields: [] };
  for (const { field, value, not } of partsOf(text)) {
    if (field !== undefined) query.fields.push({ field, value, not });
    else if (value !== "") (not ? query.without : query.words).push(value);
  }
  return query;
}

/** One condition as it stands in the search line: `-service:"old api"`. */
export function logTerm(field: string, value: string, not: boolean): string {
  const needsQuotes = value === "" || /[\s"\\]|^\/\//.test(value);
  const written = needsQuotes ? `"${value.replace(/["\\]/g, "\\$&")}"` : value;
  return `${not ? "-" : ""}${field}:${written}`;
}

/** Whether a search line can ask for a field: a name with a space in it can't stand there. */
export function canAsk(field: string): boolean {
  const { fields } = parseLogQuery(logTerm(field, "x", false));
  return fields.length === 1 && fields[0]?.field === field;
}

/** The search line without what it says about one value of a field. */
export function withoutTerm(text: string, field: string, value: string): string {
  return partsOf(text)
    .filter((part) => part.field !== field || part.value !== value)
    .map(({ written }) => written)
    .join(" ");
}

/** The search line with a condition put in, in place of any about the same field and value. */
export function withTerm(text: string, field: string, value: string, not: boolean): string {
  return `${withoutTerm(text, field, value)} ${logTerm(field, value, not)}`.trim();
}

const wordOf = (value: unknown) =>
  typeof value === "object" && value !== null ? JSON.stringify(value) : String(value);

/** All that an entry says, by the names a search line has for it. */
export function valuesOf({ level, source, values }: LogSearchEntry): Record<string, string> {
  const all = { ...(level && { level }), ...(source && { source }), ...values };
  return Object.fromEntries(
    Object.entries(all).flatMap(([field, value]) =>
      value === undefined || value === null ? [] : [[field, wordOf(value)]],
    ),
  );
}

/** Whether an entry that comes live fits: words in its text, and fields among its values. */
export function fitsLogQuery(
  { words, without, fields }: LogQuery,
  text: string,
  values: Readonly<Record<string, string>>,
): boolean {
  const all = text.toLowerCase();
  const has = (word: string) => all.includes(word.toLowerCase());
  const same = (field: string, value: string) =>
    Object.hasOwn(values, field) && values[field]?.toLowerCase() === value.toLowerCase();
  // Several values of one field: any of them. Each "not" holds by itself.
  return (
    words.every(has) &&
    !without.some(has) &&
    fields.every(({ field, value, not }) =>
      not
        ? !same(field, value)
        : fields.some((one) => !one.not && one.field === field && same(field, one.value)),
    )
  );
}
