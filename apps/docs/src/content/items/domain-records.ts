import type { DomainRecordsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<DomainRecordsOwnProps> = {
  domain: {
    type: "string",
    description: "Required. The domain the entries are for.",
  },
  records: {
    type: "readonly DomainRecord[]",
    description:
      "Required. Each with id, type, name, value and status, and priority, found, foundAt and optional as needed.",
  },
  onCheck: {
    type: "() => unknown",
    description:
      "Looks at the entries again. After a press, a promise shows as busy until the new entries are there. Without it nothing is checked.",
  },
  checkedAt: {
    type: "string | number | Date",
    description: "When they were last looked at.",
  },
  checkAgain: {
    type: "boolean",
    default: "true",
    description: "Whether it looks again by itself.",
  },
  shortNames: {
    type: "boolean",
    default: "true",
    description: "Whether names leave the domain out. A switch lets people change it.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The text and the space.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's",
    description: "The language of the time.",
  },
  now: {
    type: "string | number | Date",
    default: "the reader's clock",
    description: "The time on the server, for the time of the last check in its HTML.",
  },
  labels: {
    type: "Partial<Labels>",
    description: "The words, for another language.",
  },
};

export default {
  kind: "component",
  id: "domain-records",
  title: "Domain Records",
  description:
    "The entries to set at a domain's provider, each to copy, with whether it was found.",
  category: "data-display",
  keywords: ["dns records", "custom domain", "txt record", "cname", "domain verification"],
  imports: ["DomainRecords"],
  clientUsage: true,
  usage:
    'export function Domain() {\n  return (\n    <DomainRecords\n      domain="example.com"\n      records={[{ id: "verify", type: "TXT", name: "_verify", value: "8f2c91aa", status: "missing" }]}\n      onCheck={() => fetch("/api/domain/check", { method: "POST" })}\n    />\n  );\n}',
  examples: ["domain-records-basic", "domain-records-wrong-value"],
  exampleTitles: {
    "domain-records-basic": "Entries to set",
    "domain-records-wrong-value": "Faults said in words",
  },
  notes: [
    {
      id: "checking",
      title: "Looking up is yours",
      text: "The browser cannot look up DNS. onCheck asks your server, which looks and hands back new records. It runs on a press, and by itself after 15 and 30 seconds, then 1, 2, 5 and every 10 minutes, while something required is missing and the page can be seen. A press begins that anew, for whoever presses has just changed something. The checks that it makes by itself show nothing until an entry changes or a check fails. A press while one runs waits for that one.",
    },
    {
      id: "faults",
      title: "Faults it names",
      text: "A value saved with quotes, a target to which the domain was added because a dot was missing, and, when your server says at which name it found the value (foundAt), a domain that stands twice in the name.",
    },
  ],
  props: [{ component: "DomainRecords", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  accessibility:
    "A table with a heading for each column and a caption with the domain. Each copy button names what it copies. A change of state is said once, a press also says when nothing has changed, and every state has a sign and a word. On a narrow screen the cells stand under each other with their headings.",
} as const satisfies Item;
