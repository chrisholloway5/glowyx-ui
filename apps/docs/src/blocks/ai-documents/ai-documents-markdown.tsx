"use client";

import {
  Citation,
  Link,
  Prose,
  ProseSkip,
  StreamingText,
  type StreamingTextBlock,
  safeUrl,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { createContext, Fragment, type ReactNode, useContext } from "react";
import type { Labels } from "./ai-documents-data";
import { later } from "./ai-documents-later";
import { type Block, blocksOf, type Inline } from "./ai-documents-parse";
import type { Way } from "./ai-documents-place";

interface Around {
  /** What the numbers in the text stand for. */
  ways: readonly Way[];
  /** Opens a file at a passage. `from` is what was pressed. */
  onOpen: (way: Way, from: Element) => void;
  /** The level of a heading in the text. */
  level: 3 | 4 | 5;
  labels: Labels;
}

const AroundContext = createContext<Around | null>(null);

/** Colours, copying and folding come along with the first answer that has code in it. Until then it stands in the same lines. */
const Code = later(
  () => import("./ai-documents-code").then((file) => file.Code),
  ({ code }) => (
    <pre className="m-0 overflow-x-auto whitespace-pre rounded-lg border border-border bg-muted px-4 py-3 font-mono text-xs/5">
      {code}
    </pre>
  ),
);

/** Nothing in an answer changes its place, so the place is a name that lasts. */
const keyOf = (place: number) => `part-${place}`;

const Blocks = ({ children }: { children: readonly Block[] }) =>
  children.map((block, place) => <View key={keyOf(place)} block={block} />);

function View({ block }: { block: Block }) {
  const { labels, level = 4 } = useContext(AroundContext) ?? {};
  switch (block.kind) {
    case "paragraph":
      return (
        <p>
          <Words>{block.inside}</Words>
        </p>
      );
    case "heading": {
      const Heading = `h${block.level <= 2 ? level : level + 1}` as "h4";
      return (
        <Heading>
          <Words>{block.inside}</Words>
        </Heading>
      );
    }
    case "quote":
      return (
        <blockquote>
          <Blocks>{block.inside}</Blocks>
        </blockquote>
      );
    case "list": {
      const items = block.items.map((item, place) => (
        <li key={keyOf(place)}>
          <Item>{item}</Item>
        </li>
      ));
      return block.start === null ? <ul>{items}</ul> : <ol start={block.start}>{items}</ol>;
    }
    case "code":
      return (
        <ProseSkip className="my-4">
          <Code code={block.text} language={block.language} labels={labels?.code} />
        </ProseSkip>
      );
    case "table":
      return (
        <ProseSkip className="my-4">
          <Table size="sm" lines="rows" containerClassName="rounded-lg border border-border">
            <TableHeader>
              <TableRow>
                {block.head.map((cell, column) =>
                  // The corner over the names of the rows is no heading of anything.
                  cell.length > 0 ? (
                    <TableHead key={keyOf(column)} numeric={block.sides[column] === "end"}>
                      <Words>{cell}</Words>
                    </TableHead>
                  ) : (
                    <TableCell key={keyOf(column)} />
                  ),
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {block.rows.map((row, line) => (
                <TableRow key={keyOf(line)}>
                  {row.map((cell, column) => (
                    <TableCell
                      key={keyOf(column)}
                      numeric={block.sides[column] === "end"}
                      className={block.sides[column] === "center" ? "text-center" : undefined}
                    >
                      <Words>{cell}</Words>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ProseSkip>
      );
    default:
      return <hr />;
  }
}

/** An entry of a list that is one paragraph stands in its line without one. */
function Item({ children: [first, ...others] }: { children: readonly Block[] }) {
  if (first?.kind !== "paragraph") return first && <Blocks>{[first, ...others]}</Blocks>;
  return (
    <>
      <Words>{first.inside}</Words>
      <Blocks>{others}</Blocks>
    </>
  );
}

function Words({ children }: { children: readonly Inline[] }): ReactNode {
  return children.map((part, place) => {
    const key = keyOf(place);
    switch (part.kind) {
      case "text":
        return <Fragment key={key}>{part.text}</Fragment>;
      case "code":
        return <code key={key}>{part.text}</code>;
      case "strong":
      case "em":
      case "del": {
        const Marked = part.kind;
        return (
          <Marked key={key}>
            <Words>{part.inside}</Words>
          </Marked>
        );
      }
      case "link":
        return (
          <SafeLink key={key} href={part.href}>
            <Words>{part.inside}</Words>
          </SafeLink>
        );
      case "source":
        return <Mark key={key} number={part.index} />;
      default:
        return <br key={key} />;
    }
  });
}

/** A model wrote the address, so only one of the web or for a mail is a link. */
function SafeLink({ href, children }: { href: string; children: ReactNode }) {
  const url = safeUrl(href, { relative: false });
  return url ? (
    <Link href={url.href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </Link>
  ) : (
    children
  );
}

function Mark({ number }: { number: number }) {
  const { ways, onOpen, labels } = useContext(AroundContext) ?? {};
  if (!labels) return null;
  const way = ways?.find(({ passage }) => passage.index === number);
  const isReady = way?.file?.status === "ready";
  return (
    <Citation
      index={number}
      size="sm"
      source={
        way && {
          title: titleOf(way, labels),
          // What is wrong with it is said before somebody follows it.
          host: troubleOf(way, labels) ?? "",
          quote: way.passage.quote,
        }
      }
      onOpenSource={
        way && isReady ? (_, { currentTarget }) => onOpen?.(way, currentTarget) : undefined
      }
      labels={labels.citation}
    />
  );
}

/** The name of a file, with the page that a passage is really on. */
export const titleOf = ({ passage, page, isKnown }: Way, labels: Labels) =>
  labels.at(passage.name, isKnown ? page : undefined);

/** What to know of a passage before one relies on it. */
export function troubleOf({ passage, file, doubt }: Way, labels: Labels): string | undefined {
  if (!file) return labels.gone;
  if (file.status !== "ready") return labels.shut;
  if (doubt === "changed") return labels.unsure;
  return doubt === "no-page" ? labels.noPage(passage.page ?? 0) : undefined;
}

const draw = (markdown: string, isOpen: boolean) => <Blocks>{blocksOf(markdown, isOpen)}</Blocks>;
const drawPart = (markdown: string) => draw(markdown, true);
const drawWhole = (markdown: string, { settled }: StreamingTextBlock) => draw(markdown, !settled);

export interface AnswerTextProps extends Around {
  /** Markdown. */
  text: string;
  /** Whether more of it is to come. */
  isWriting: boolean;
  /** Whether it ends where it should, and wasn't stopped or cut off. */
  isWhole: boolean;
}

/** The words of an answer, drawn as they come. With an engine for Markdown of your own, call it in `draw`. */
export function AnswerText({ text, isWriting, isWhole, ...around }: AnswerTextProps) {
  return (
    <AroundContext.Provider value={around}>
      <Prose
        measure="none"
        className="w-full min-w-0"
        render={
          <StreamingText
            text={text}
            streaming={isWriting}
            renderMarkdown={isWhole ? drawWhole : drawPart}
          />
        }
      />
    </AroundContext.Provider>
  );
}
