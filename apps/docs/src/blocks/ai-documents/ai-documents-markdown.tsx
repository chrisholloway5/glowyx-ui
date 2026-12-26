"use client";

import {
  Citation,
  CodeBlock,
  Link,
  Prose,
  ProseSkip,
  StreamingText,
  safeUrl,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { createContext, type ReactNode, useContext } from "react";
import type { Labels } from "./ai-documents-data";
import type { DocFile, Passage } from "./ai-documents-types";

interface Around {
  /** What the numbers in the text stand for. */
  passages: readonly Passage[];
  /** Those that are still there. */
  files: readonly DocFile[];
  onOpen: (passage: Passage) => void;
  /** The level of a heading in the text. */
  level: 3 | 4 | 5;
  labels: Labels;
}

const AroundContext = createContext<Around | null>(null);

type Block =
  | { kind: "paragraph" | "heading"; text: string }
  | { kind: "list"; start: number | null; items: string[] }
  | { kind: "code"; language: string; text: string }
  | { kind: "table"; head: string[]; ends: boolean[]; rows: string[][] };

const point = /^\s{0,3}(?:[-*+]|(\d{1,9})[.)])\s+(.*)$/;
const heading = /^#{1,6}\s+(.*)$/;
const fence = /^\s{0,3}(`{3,}|~{3,})\s*(\S*)/;
const rule = /^\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?$/;
const cellsOf = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

/** Some close a heading with the signs that began it: "## Bread ##". That of "C#" belongs to the word. */
function withoutEnd(title: string): string {
  const text = title.trim();
  let end = text.length;
  while (text[end - 1] === "#") end--;
  return end === 0 || text[end - 1] === " " ? text.slice(0, end).trimEnd() : text;
}

/** Paragraphs, headings, lists, tables and code. What it doesn't know, HTML among it, stays the text that it is. */
export function blocksOf(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  /** What the next line may go on with. */
  let open: Block | null = null;
  for (let at = 0; at < lines.length; at++) {
    const line = lines[at] ?? "";
    const [, marks, language = ""] = fence.exec(line) ?? [];
    if (marks) {
      const code: string[] = [];
      while (++at < lines.length && !lines[at]?.trim().startsWith(marks))
        code.push(lines[at] ?? "");
      blocks.push({ kind: "code", language, text: code.join("\n") });
      open = null;
      continue;
    }
    if (!line.trim()) {
      // A list goes on over an empty line, a paragraph doesn't.
      if (open?.kind !== "list") open = null;
      continue;
    }
    const below = lines[at + 1]?.trim() ?? "";
    if (line.includes("|") && below.includes("|") && rule.test(below)) {
      const head = cellsOf(line);
      const ends = cellsOf(lines[++at] ?? "").map((cell) => /^-+:$/.test(cell));
      const rows: string[][] = [];
      while (lines[at + 1]?.includes("|")) {
        const cells = cellsOf(lines[++at] ?? "");
        rows.push(head.map((_, column) => cells[column] ?? ""));
      }
      blocks.push({ kind: "table", head, ends, rows });
      open = null;
      continue;
    }
    const title = heading.exec(line)?.[1];
    const item = point.exec(line);
    if (title) {
      blocks.push({ kind: "heading", text: withoutEnd(title) });
      open = null;
    } else if (item) {
      const [, number, text = ""] = item;
      const isNumbered = number !== undefined;
      if (open?.kind !== "list" || (open.start !== null) !== isNumbered) {
        open = { kind: "list", start: isNumbered ? Number(number) : null, items: [] };
        blocks.push(open);
      }
      open.items.push(text);
    } else if (open?.kind === "list" && /^\s{2,}/.test(line)) {
      open.items.push(`${open.items.pop() ?? ""} ${line.trim()}`);
    } else if (open?.kind === "paragraph") {
      open.text += ` ${line.trim()}`;
    } else {
      open = { kind: "paragraph", text: line.trim() };
      blocks.push(open);
    }
  }
  return blocks;
}

/** Code, bold, set apart, a passage such as `[^1]`, and a link. */
const marked =
  /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\s][^*\n]*\*|\s{0,3}\[\^\d{1,3}\]|\[[^\]\n]{1,300}\]\([^\s()]{1,2000}\))/;

function Words({ children }: { children: string }): ReactNode {
  return Object.entries(children.split(marked)).map(([key, part]) => {
    if (Number(key) % 2 === 0) return part;
    if (part.startsWith("`")) return <code key={key}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**")) return <strong key={key}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*")) return <em key={key}>{part.slice(1, -1)}</em>;
    const passage = /\[\^(\d+)\]$/.exec(part)?.[1];
    if (passage) return <Mark key={key} number={Number(passage)} />;
    const [, name = "", address = ""] = /^\[(.*)\]\((.*)\)$/.exec(part) ?? [];
    // A model wrote the address. Only one of the web or for a mail is a link.
    const url = safeUrl(address, { relative: false });
    if (!url) return name;
    return (
      <Link key={key} href={url.href} target="_blank" rel="noopener noreferrer nofollow">
        {name}
      </Link>
    );
  });
}

function Mark({ number }: { number: number }) {
  const { passages, files, onOpen, labels } = useContext(AroundContext) ?? {};
  if (!labels) return null;
  const passage = passages?.find(({ index }) => index === number);
  const isThere = files?.some(({ id }) => id === passage?.file);
  return (
    <Citation
      index={number}
      size="sm"
      source={
        passage && {
          title: labels.at(passage.name, passage.page),
          host: isThere ? "" : labels.gone,
          quote: passage.quote,
        }
      }
      onOpenSource={passage && isThere ? () => onOpen?.(passage) : undefined}
      labels={labels.citation}
    />
  );
}

function View({ block, level }: { block: Block; level: Around["level"] }) {
  const { labels } = useContext(AroundContext) ?? {};
  switch (block.kind) {
    case "paragraph":
      return (
        <p>
          <Words>{block.text}</Words>
        </p>
      );
    case "heading": {
      const Heading = `h${level}` as "h4";
      return (
        <Heading>
          <Words>{block.text}</Words>
        </Heading>
      );
    }
    case "list": {
      const items = Object.entries(block.items).map(([key, item]) => (
        <li key={key}>
          <Words>{item}</Words>
        </li>
      ));
      return block.start === null ? <ul>{items}</ul> : <ol start={block.start}>{items}</ol>;
    }
    case "code":
      return (
        <ProseSkip className="my-4">
          <CodeBlock code={block.text} language={block.language} size="sm" labels={labels?.code} />
        </ProseSkip>
      );
    default:
      return (
        <ProseSkip className="my-4">
          <Table size="sm" lines="rows" containerClassName="rounded-lg border border-border">
            <TableHeader>
              <TableRow>
                {Object.entries(block.head).map(([key, cell]) =>
                  // The corner over the names of the rows is no heading of anything.
                  cell ? (
                    <TableHead key={key} numeric={block.ends[Number(key)]}>
                      <Words>{cell}</Words>
                    </TableHead>
                  ) : (
                    <TableCell key={key} />
                  ),
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(block.rows).map(([line, row]) => (
                <TableRow key={line}>
                  {Object.entries(row).map(([key, cell]) => (
                    <TableCell key={key} numeric={block.ends[Number(key)]}>
                      <Words>{cell}</Words>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ProseSkip>
      );
  }
}

function Markdown({ children }: { children: string }) {
  const { level = 4 } = useContext(AroundContext) ?? {};
  return Object.entries(blocksOf(children)).map(([key, block]) => (
    <View key={key} block={block} level={level} />
  ));
}

const draw = (markdown: string) => <Markdown>{markdown}</Markdown>;

export interface AnswerTextProps extends Around {
  /** Markdown. */
  text: string;
  /** Whether more of it is to come. */
  isWriting: boolean;
}

/** The words of an answer, drawn as they come. With an engine for Markdown of your own, call it in `draw`. */
export function AnswerText({ text, isWriting, ...around }: AnswerTextProps) {
  return (
    <AroundContext.Provider value={around}>
      <Prose
        measure="none"
        className="w-full min-w-0"
        render={<StreamingText text={text} streaming={isWriting} renderMarkdown={draw} />}
      />
    </AroundContext.Provider>
  );
}
