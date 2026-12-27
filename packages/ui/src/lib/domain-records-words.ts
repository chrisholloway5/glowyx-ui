export type DomainRecordStatus = "found" | "missing" | "wrong" | "checking";

/** One entry to set at the domain's provider. */
export interface DomainRecord {
  id: string;
  type: "TXT" | "CNAME" | "MX" | "A" | "AAAA";
  /** The whole name, the part before the domain, or "@" for the domain itself. */
  name: string;
  value: string;
  priority?: number | undefined;
  status: DomainRecordStatus;
  /** What was found at the name instead. */
  found?: readonly string[] | undefined;
  /** The name at which the value was found instead. */
  foundAt?: string | undefined;
  /** Not needed for the domain to work. */
  optional?: boolean | undefined;
}

export interface DomainRecordsLabels {
  /** The name of the table. Default "Entries for example.com". */
  table: (domain: string) => string;
  /** The column headings. Default "Type". */
  type: string;
  /** Default "Name". */
  name: string;
  /** Default "Value". */
  value: string;
  /** Default "State". */
  state: string;
  /** Default "Priority 10". */
  priority: (priority: number) => string;
  /** Default "Optional". */
  optional: string;
  /** Default "Found". */
  found: string;
  /** Default "Not found yet". */
  missing: string;
  /** Default "Another value". */
  wrong: string;
  /** Default "Checking". */
  checking: string;
  /**
   * An entry in a sentence. `name` is given when two have the same kind: the entry's name, or its
   * value where that is the same too. Default "TXT entry".
   */
  entry: (type: string, name: string | undefined) => string;
  /** Default "Copy the name of the TXT entry". */
  copyName: (entry: string) => string;
  /** Default "Copy the value of the TXT entry". */
  copyValue: (entry: string) => string;
  /** Default "Copied". */
  copied: string;
  /** Default "Not copied". */
  notCopied: string;
  /** Said when an entry changes. Default "TXT entry found". */
  said: (entry: string, status: Exclude<DomainRecordStatus, "checking">) => string;
  /** Before what was found. Default "Found instead:". */
  instead: string;
  /** Default "The value was saved with quotes around it. Save it without them." */
  quoted: string;
  /** Default "The domain was added to the end of the value. Put a dot after the last letter." */
  dot: string;
  /** Default "The domain stands twice in the name. Enter only _verify." */
  doubled: (shortName: string) => string;
  /** Default "Short names". */
  shortNames: string;
  /** Default "Check now". */
  check: string;
  /** Before the time of the last check. Default "Last checked". */
  checked: string;
  /** Default "All entries are found." */
  all: string;
  /** While one that is optional isn't found. Default "All entries that are needed are found." */
  needed: string;
  /** Said when a press on the button brought nothing new. Default "Nothing has changed". */
  unchanged: string;
  /** Default "A change can take a while. This can take up to 48 hours." */
  wait: string;
  /** Default "The entries couldn't be checked. Try again." */
  failed: string;
}

export const defaultLabels: DomainRecordsLabels = {
  table: (domain) => `Entries for ${domain}`,
  type: "Type",
  name: "Name",
  value: "Value",
  state: "State",
  priority: (priority) => `Priority ${priority}`,
  optional: "Optional",
  found: "Found",
  missing: "Not found yet",
  wrong: "Another value",
  checking: "Checking",
  entry: (type, name) => (name === undefined ? `${type} entry` : `${type} entry ${name}`),
  copyName: (entry) => `Copy the name of the ${entry}`,
  copyValue: (entry) => `Copy the value of the ${entry}`,
  copied: "Copied",
  notCopied: "Not copied",
  said: (entry, status) =>
    `${entry} ${{ found: "found", missing: "not found yet", wrong: "has another value" }[status]}`,
  instead: "Found instead:",
  quoted: "The value was saved with quotes around it. Save it without them.",
  dot: "The domain was added to the end of the value. Put a dot after the last letter.",
  doubled: (shortName) => `The domain stands twice in the name. Enter only ${shortName}.`,
  shortNames: "Short names",
  check: "Check now",
  checked: "Last checked",
  all: "All entries are found.",
  needed: "All entries that are needed are found.",
  unchanged: "Nothing has changed",
  wait: "A change can take a while. This can take up to 48 hours.",
  failed: "The entries couldn't be checked. Try again.",
};

const bare = (name: string) => name.trim().replace(/\.$/, "");
/** Large and small letters are the same in a name. */
const same = (one: string, other: string) => bare(one).toLowerCase() === bare(other).toLowerCase();

/** The whole name of an entry, and the part before the domain. */
export function namesOf(name: string, domain: string): { whole: string; short: string } {
  const host = bare(domain);
  const given = bare(name);
  if (!given || given === "@" || same(given, host)) return { whole: host, short: "@" };
  const at = given.length - host.length - 1;
  return at > 0 && same(given.slice(at), `.${host}`)
    ? { whole: given, short: given.slice(0, at) }
    : { whole: `${given}.${host}`, short: given };
}

/** One of the faults that people make at their provider, in words. */
export function hintOf(
  record: DomainRecord,
  domain: string,
  words: DomainRecordsLabels,
): string | undefined {
  if (record.status === "found" || record.status === "checking") return undefined;
  const { whole, short } = namesOf(record.name, domain);
  if (record.foundAt !== undefined && same(record.foundAt, `${whole}.${bare(domain)}`)) {
    return words.doubled(short);
  }
  for (const found of record.found ?? []) {
    if (found === `"${record.value}"` || found === `'${record.value}'`) return words.quoted;
    if (same(found, `${bare(record.value)}.${bare(domain)}`)) return words.dot;
  }
  return undefined;
}

/** An entry in a sentence, told apart from the others of its kind. */
export function entryOf(
  record: DomainRecord,
  records: readonly DomainRecord[],
  domain: string,
  words: DomainRecordsLabels,
): string {
  const { short } = namesOf(record.name, domain);
  const alike = records.filter((other) => other !== record && other.type === record.type);
  const { value } = record;
  return words.entry(
    record.type,
    !alike.length
      ? undefined
      : alike.some((other) => same(namesOf(other.name, domain).short, short))
        ? // A key can have hundreds of signs, and nobody listens to them all.
          value.length > 40
          ? `${value.slice(0, 40)}…`
          : value
        : short,
  );
}
