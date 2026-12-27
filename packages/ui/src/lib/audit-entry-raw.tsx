/** The raw record of an Audit Entry, to open and copy. Only AuditEntry, a client component, draws it. */
import { ChevronRightIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { AuditEntryData, AuditEntryLabels } from "../components/ui/audit-entry.js";
import { Button } from "../components/ui/button.js";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../components/ui/collapsible.js";
import { CopyButton } from "../components/ui/copy-button.js";
import type { JsonViewer } from "../components/ui/json-viewer.js";
import { jsonText } from "./json-nodes.js";

/** A shorter secret is covered only where it is the whole value, or each 1 of a record would go. */
const SHORT = 4;

/**
 * The record without the values of hidden changes: what isn't drawn above mustn't be read below. It
 * finds them as they are, and not in another form.
 */
export function covered(raw: unknown, changes: AuditEntryData["changes"], word: string): unknown {
  const secrets: string[] = [];
  for (const { hidden, before, after } of changes ?? []) {
    if (!hidden) continue;
    for (const value of [before, after]) {
      if (value !== "" && (typeof value === "string" || typeof value === "number")) {
        secrets.push(String(value));
      }
    }
  }
  if (secrets.length === 0) return raw;
  // One secret may begin like another.
  const inside = secrets
    .filter(({ length }) => length >= SHORT)
    .sort((a, b) => b.length - a.length);

  const copies = new Map<object, object>();
  const waiting: [from: object, to: object][] = [];
  const cover = (value: unknown): unknown => {
    if (typeof value === "string") {
      if (secrets.includes(value)) return word;
      return inside.reduce((text, secret) => text.split(secret).join(word), value);
    }
    if (typeof value === "number" || typeof value === "bigint") {
      return secrets.includes(String(value)) ? word : value;
    }
    const isList = Array.isArray(value);
    if (!isList && Object.prototype.toString.call(value) !== "[object Object]") return value;
    const known = copies.get(value as object);
    if (known) return known;
    const copy = isList ? [] : {};
    copies.set(value as object, copy);
    waiting.push([value as object, copy]);
    return copy;
  };

  let whole = raw;
  if (typeof raw === "string") {
    try {
      whole = JSON.parse(raw);
    } catch {
      // A text of another kind.
    }
  }
  const record = cover(whole);
  // One after the other: a record may be nested deeper than functions can call each other.
  for (let next = waiting.pop(); next; next = waiting.pop()) {
    const [from, to] = next;
    for (const [key, value] of Object.entries(from)) {
      // Not `to[key] =`, which "__proto__" would take for something else.
      Object.defineProperty(to, cover(key) as string, {
        value: cover(value),
        configurable: true,
        enumerable: true,
        writable: true,
      });
    }
  }
  return record;
}

export function RawRecord({
  entry: { raw, changes },
  labels,
}: {
  entry: AuditEntryData;
  labels: AuditEntryLabels;
}) {
  const record = useMemo(() => covered(raw, changes, labels.hidden), [raw, changes, labels.hidden]);
  // The tree comes when somebody opens it, and not with the page.
  const [Tree, setTree] = useState<typeof JsonViewer | "failed">();
  const load = () => {
    import("../components/ui/json-viewer.js").then(
      (loaded) => setTree(() => loaded.JsonViewer),
      () => setTree("failed"),
    );
  };

  return (
    <div data-slot="audit-entry-raw" className="flex min-w-0 flex-col items-start gap-2">
      <CopyButton
        // Not fetched on the press: what comes later isn't always let onto the clipboard.
        value={() => (typeof record === "string" ? record : jsonText(record))}
        label={labels.copy}
        copiedLabel={labels.copied}
        errorLabel={labels.notCopied}
        showLabel
        variant="outline"
        size="sm"
      />
      <Collapsible onOpenChange={(open) => open && load()} className="w-full min-w-0">
        <CollapsibleTrigger render={<Button variant="ghost" size="sm" className="-ms-3.5" />}>
          <ChevronRightIcon
            data-slot="audit-entry-icon"
            aria-hidden="true"
            className="size-4 shrink-0 in-data-panel-open:rotate-90 rtl:-scale-x-100 rtl:in-data-panel-open:-rotate-90"
          />
          {labels.raw}
        </CollapsibleTrigger>
        <CollapsibleContent>
          {Tree === "failed" ? (
            <p
              data-slot="audit-entry-failed"
              role="alert"
              className="m-0 font-medium text-destructive"
            >
              {labels.notLoaded}
            </p>
          ) : (
            Tree && (
              <Tree
                value={record}
                label={labels.raw}
                size="sm"
                surface="muted"
                labels={labels.tree}
              />
            )
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
