// biome-ignore-all lint/suspicious/noArrayIndexKey: the parts of a text never change places
"use client";

// It isn't written for the browser alone, but a page would send a long text in parts, and then its notes would be
// counted before the last of them is there.
import {
  AnchorHeading,
  Blockquote,
  BlockquoteSource,
  BlockquoteText,
  Callout,
  CalloutContent,
  CalloutTitle,
  Code,
  Figure,
  FigureCaption,
  FootnoteRef,
  Link,
  Sidenote,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { addressOf } from "@/content/paper";
import type { Block, Extras, Inline, NoteTone } from "@/lib/markdown";

type Notes = Extras["notes"];

/** The words of a line, with what stands in them. */
export function Words({ inside, notes }: { inside: readonly Inline[]; notes?: Notes }): ReactNode {
  return inside.map((each, key) => {
    if (each.kind === "text") return each.text;
    if (each.kind === "code") return <Code key={key}>{each.text}</Code>;
    if (each.kind === "note") {
      const words = <Words inside={notes?.get(each.id) ?? []} />;
      return each.id.startsWith("side-") ? (
        <Sidenote key={key} mark="none">
          {words}
        </Sidenote>
      ) : (
        <FootnoteRef key={key} id={each.id}>
          {words}
        </FootnoteRef>
      );
    }
    const inner = <Words inside={each.inside} notes={notes} />;
    if (each.kind === "strong") return <strong key={key}>{inner}</strong>;
    if (each.kind === "em") return <em key={key}>{inner}</em>;
    return (
      <Link key={key} href={each.href}>
        {inner}
      </Link>
    );
  });
}

const tones = {
  note: "info",
  tip: "success",
  warning: "warning",
} as const satisfies Record<NoteTone, string>;

function BlockOf({ block, notes }: { block: Block; notes?: Notes }): ReactNode {
  const words = (inside: readonly Inline[]) => <Words inside={inside} notes={notes} />;
  switch (block.kind) {
    case "heading":
      return (
        <AnchorHeading id={block.id} level={block.level}>
          {words(block.inside)}
        </AnchorHeading>
      );
    case "paragraph":
      return <p>{words(block.inside)}</p>;
    case "list": {
      const items = block.items.map((item, i) => {
        const [only, ...others] = item;
        const isLine = only?.kind === "paragraph" && others.length === 0;
        return (
          <li key={i}>{isLine ? words(only.inside) : <Blocks blocks={item} notes={notes} />}</li>
        );
      });
      return block.ordered ? <ol start={block.start}>{items}</ol> : <ul>{items}</ul>;
    }
    case "code":
      // Its lines break: a box to be pushed sideways can't be reached by keyboard everywhere.
      return (
        <pre className="whitespace-pre-wrap wrap-anywhere">
          <code>{block.text}</code>
        </pre>
      );
    case "note":
      return (
        <Callout tone={tones[block.tone]} variant="plain">
          {block.title.length > 0 && <CalloutTitle>{words(block.title)}</CalloutTitle>}
          <CalloutContent>
            <Blocks blocks={block.inside} notes={notes} />
          </CalloutContent>
        </Callout>
      );
    case "quote":
      return (
        <Blockquote>
          <BlockquoteText render={<div />}>
            <Blocks blocks={block.inside} notes={notes} />
          </BlockquoteText>
          {block.source.length > 0 && <BlockquoteSource>{words(block.source)}</BlockquoteSource>}
        </Blockquote>
      );
    case "picture":
      return (
        <Figure>
          <div className="aspect-3/2 overflow-clip bg-muted">
            {/* biome-ignore lint/performance/noImgElement: its size is known, and a drawing has one file for all widths */}
            <img
              src={addressOf(`/pictures/${block.src}`)}
              alt={block.alt}
              width={block.width}
              height={block.height}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          </div>
          {block.caption.length > 0 && <FigureCaption>{words(block.caption)}</FigureCaption>}
        </Figure>
      );
    case "table":
      return (
        <Table size="sm">
          <TableHeader>
            <TableRow>
              {block.head.map((cell, i) => (
                <TableHead key={i} numeric={block.numeric[i]}>
                  {words(cell)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {block.rows.map((row, i) => (
              <TableRow key={i}>
                {row.map((cell, j) => (
                  <TableCell key={j} numeric={block.numeric[j]}>
                    {words(cell)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      );
  }
}

/** A text from a Markdown file as it stands on a page. */
export const Blocks = ({ blocks, notes }: { blocks: readonly Block[]; notes?: Notes }) =>
  blocks.map((block, i) => <BlockOf key={i} block={block} notes={notes} />);
