import { Code2, Quote, Table2 } from "lucide-react";
import type { Marks as Has } from "@/lib/gist";

const count = (many: number, one: string, more: string) => `${many} ${many === 1 ? one : more}`;

/** What an answer has in it, as people look for it again: "the one with the table". */
export function Marks({
  marks: { tables, code, sources },
  showsWords = false,
}: {
  marks: Has;
  showsWords?: boolean;
}) {
  const all = [
    { key: "tables", many: tables, words: count(tables, "table", "tables"), Icon: Table2 },
    { key: "code", many: code, words: count(code, "line of code", "lines of code"), Icon: Code2 },
    { key: "sources", many: sources, words: count(sources, "source", "sources"), Icon: Quote },
  ].filter(({ many }) => many > 0);
  if (all.length === 0) return null;
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {all.map(({ key, words, Icon }) => (
        <span key={key} className="inline-flex items-center gap-1">
          <Icon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className={showsWords ? undefined : "sr-only"}>{words}</span>
        </span>
      ))}
    </span>
  );
}
