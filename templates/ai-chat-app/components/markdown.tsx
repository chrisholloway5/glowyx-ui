"use client";

import {
  Citation,
  Link,
  ProseSkip,
  safeUrl,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Code as Word,
} from "glowyx-ui";
import { createContext, Fragment, memo, type ReactNode, useContext } from "react";
import { type Block, blocksOf, type Inline } from "@/lib/markdown";
import { citationOf } from "@/lib/source";
import type { Source } from "@/lib/types";
import { Code } from "./code";

/** The sources of the answer that is drawn, and what a press on one of them does. */
export const SourcesContext = createContext<{
  sources: readonly Source[];
  onOpen?: (source: Source) => void;
}>({ sources: [] });

interface MarkdownProps {
  children: string;
  /** Whether more may follow, or was to. */
  isOpen?: boolean;
}

/**
 * Draws what an assistant has written. Its text is never trusted: there is no HTML in it, a link that isn't safe to
 * follow stays words, and a picture is a link, as its address would tell somebody else who reads this.
 */
export const Markdown = memo(function Markdown({ children, isOpen }: MarkdownProps) {
  return blocksOf(children, isOpen).map((block, place) => (
    <BlockView key={keyOf(place)} block={block} />
  ));
});

/** Nothing in an answer changes its place, so the place is a name that lasts. */
const keyOf = (place: number) => `part-${place}`;

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case "paragraph":
      return (
        <p>
          <Words>{block.inside}</Words>
        </p>
      );
    case "heading": {
      // The question above is an h2.
      const Heading = block.level <= 2 ? "h3" : "h4";
      return (
        <Heading>
          <Words>{block.inside}</Words>
        </Heading>
      );
    }
    case "code":
      return (
        <ProseSkip className="my-4">
          <Code code={block.text} language={block.language} />
        </ProseSkip>
      );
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
    case "table":
      return (
        <ProseSkip className="my-4">
          <Table size="sm" lines="rows" containerClassName="rounded-lg border border-border">
            <TableHeader>
              <TableRow>
                {block.head.map((cell, column) => (
                  <TableHead key={keyOf(column)} numeric={block.sides[column] === "end"}>
                    <Words>{cell}</Words>
                  </TableHead>
                ))}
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

const Blocks = ({ children }: { children: readonly Block[] }) =>
  children.map((block, place) => <BlockView key={keyOf(place)} block={block} />);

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
        return <Word key={key}>{part.text}</Word>;
      case "strong":
      case "em":
      case "del": {
        const Mark = part.kind;
        return (
          <Mark key={key}>
            <Words>{part.inside}</Words>
          </Mark>
        );
      }
      case "link":
        return (
          <SafeLink key={key} href={part.href}>
            <Words>{part.inside}</Words>
          </SafeLink>
        );
      case "source":
        return <Cited key={key} index={part.index} />;
      default:
        return <br key={key} />;
    }
  });
}

/** An assistant wrote the address, so only one of the web or of a mail is a link. */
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

function Cited({ index }: { index: number }) {
  const { sources, onOpen } = useContext(SourcesContext);
  const source = sources.find((each) => each.index === index);
  return (
    <Citation
      index={index}
      source={source && citationOf(source)}
      onOpenSource={source?.file && onOpen ? () => onOpen(source) : undefined}
    />
  );
}
