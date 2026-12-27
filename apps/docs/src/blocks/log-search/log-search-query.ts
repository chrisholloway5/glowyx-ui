/** What a search line asks for. A server reads it with the same function as the page. */
export interface LogQuery {
  /** Texts to look for. A minus in front of a word stays with it. */
  words: string[];
  fields: { field: string; value: string; not: boolean }[];
}

// A minus, a name with its colon, and a value: in quotes, or up to the next space.
const term =
  /(-?)(?:([\p{L}_][\p{L}\p{N}_.-]*):)?(?:"((?:\\[\s\S]|[^"\\])*)(?:"|\\?$)|([^\s"]+))/gu;

/** `level:error -service:"old api" timeout` in its parts. */
export function parseLogQuery(text: string): LogQuery {
  const words: string[] = [];
  const fields: LogQuery["fields"] = [];
  for (const [all, minus, name, quoted, plain] of text.matchAll(term)) {
    const value = quoted === undefined ? (plain ?? "") : quoted.replace(/\\([\s\S])/g, "$1");
    if (name !== undefined) fields.push({ field: name, value, not: minus === "-" });
    else if (value !== "") words.push(quoted === undefined ? all : minus + value);
  }
  return { words, fields };
}

/** One condition as it stands in the search line: `-service:"old api"`. */
export function logTerm(field: string, value: string, not: boolean): string {
  const needsQuotes = value === "" || /[\s"\\]/.test(value);
  const written = needsQuotes ? `"${value.replace(/["\\]/g, "\\$&")}"` : value;
  return `${not ? "-" : ""}${field}:${written}`;
}

/** The search line with a condition put in, in place of any about the same field and value. */
export function withTerm(text: string, field: string, value: string, not: boolean): string {
  const kept = [...text.matchAll(term)]
    .filter(([, , name, quoted, plain]) => {
      const old = quoted === undefined ? plain : quoted.replace(/\\([\s\S])/g, "$1");
      return name !== field || old !== value;
    })
    .map(([all]) => all);
  return [...kept, logTerm(field, value, not)].join(" ");
}

/** Whether an entry that comes live fits: words in its text, and fields among its values. */
export function fitsLogQuery(
  { words, fields }: LogQuery,
  text: string,
  values: Readonly<Record<string, string>>,
): boolean {
  const all = text.toLowerCase();
  const found = (word: string) =>
    word.startsWith("-") && word.length > 1
      ? !all.includes(word.slice(1).toLowerCase())
      : all.includes(word.toLowerCase());
  const same = (field: string, value: string) =>
    values[field]?.toLowerCase() === value.toLowerCase();
  // Several values of one field: any of them. Each "not" holds by itself.
  return (
    words.every(found) &&
    fields.every(({ field, value, not }) =>
      not
        ? !same(field, value)
        : fields.some((one) => !one.not && one.field === field && same(field, one.value)),
    )
  );
}
