// biome-ignore-all lint/suspicious/noArrayIndexKey: the parts of a text never change places
import {
  AnchorHeading,
  Callout,
  CalloutContent,
  CalloutTitle,
  Code,
  CodeBlock,
  Figure,
  FigureCaption,
  Link,
  Prose,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { CodeTabs } from "@/components/code-tabs";
import { Drawing } from "@/components/drawing";
import { addressOf } from "@/content/product";
import { words } from "@/content/words";
import { pictureFile } from "@/lib/handbook";
import type { Block, CodeFile, Inline, NoteTone } from "@/lib/markdown";
import { pictureSize } from "@/lib/picture-size";

function Words({ inside }: { inside: readonly Inline[] }): ReactNode {
  return inside.map((each, key) => {
    if (each.kind === "text") return each.text;
    if (each.kind === "code") return <Code key={key}>{each.text}</Code>;
    const inner = <Words inside={each.inside} />;
    if (each.kind === "strong") return <strong key={key}>{inner}</strong>;
    if (each.kind === "em") return <em key={key}>{inner}</em>;
    return (
      <Link key={key} href={each.href}>
        {inner}
      </Link>
    );
  });
}

function Listing({ code, language, title, mark, numbers }: CodeFile) {
  return (
    <CodeBlock
      code={code}
      language={language}
      title={title}
      markLines={mark}
      lineNumbers={numbers}
      diff={language === "diff"}
    />
  );
}

const tones = {
  note: "info",
  tip: "success",
  warning: "warning",
  caution: "error",
} as const satisfies Record<NoteTone, string>;

function Picture({ src, alt, caption }: { src: string; alt: string; caption: readonly Inline[] }) {
  const [, drawing] = /^drawing:(.+)$/.exec(src) ?? [];
  return (
    <Figure>
      {drawing ? (
        <Drawing name={drawing} alt={alt} />
      ) : (
        // biome-ignore lint/performance/noImgElement: its size is known, and it is as small as its owner made it
        <img
          src={addressOf(`/pictures/${src}`)}
          alt={alt}
          {...pictureSize(pictureFile(src))}
          loading="lazy"
          className="h-auto w-full border"
        />
      )}
      {caption.length > 0 && (
        <FigureCaption>
          <Words inside={caption} />
        </FigureCaption>
      )}
    </Figure>
  );
}

function BlockOf({ block }: { block: Block }): ReactNode {
  if (block.kind === "heading") {
    return (
      <AnchorHeading id={block.id} level={block.level}>
        <Words inside={block.inside} />
      </AnchorHeading>
    );
  }
  if (block.kind === "paragraph") {
    return (
      <p>
        <Words inside={block.inside} />
      </p>
    );
  }
  if (block.kind === "list") {
    const items = block.items.map((item, i) => {
      const [only, ...others] = item;
      const isLine = only?.kind === "paragraph" && others.length === 0;
      return <li key={i}>{isLine ? <Words inside={only.inside} /> : <Blocks blocks={item} />}</li>;
    });
    return block.ordered ? <ol start={block.start}>{items}</ol> : <ul>{items}</ul>;
  }
  if (block.kind === "code") {
    const [first, ...others] = block.files;
    if (!first) return null;
    if (others.length === 0) {
      return (
        <div>
          <Listing {...first} />
        </div>
      );
    }
    const tabs = block.files.map((file, i) => ({
      name: file.tab ?? `${i + 1}`,
      code: <Listing {...file} />,
    }));
    return <CodeTabs label={words.languages} tabs={tabs} />;
  }
  if (block.kind === "note") {
    return (
      <Callout tone={tones[block.tone]} variant="plain" toneLabel={words.notes[block.tone]}>
        {block.title.length > 0 && (
          <CalloutTitle>
            <Words inside={block.title} />
          </CalloutTitle>
        )}
        <CalloutContent>
          <Blocks blocks={block.inside} />
        </CalloutContent>
      </Callout>
    );
  }
  if (block.kind === "quote") {
    return (
      <blockquote>
        <Blocks blocks={block.inside} />
      </blockquote>
    );
  }
  if (block.kind === "picture") return <Picture {...block} />;
  return (
    <Table size="sm" className="[&_code]:whitespace-nowrap [&_td:last-child]:min-w-36">
      <TableHeader>
        <TableRow>
          {block.head.map((cell, i) => (
            <TableHead key={i} numeric={block.numeric[i]}>
              <Words inside={cell} />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {block.rows.map((row, i) => (
          <TableRow key={i}>
            {row.map((cell, j) => (
              <TableCell key={j} numeric={block.numeric[j]}>
                <Words inside={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const Blocks = ({ blocks }: { blocks: readonly Block[] }) =>
  blocks.map((block, i) => <BlockOf key={i} block={block} />);

/** The text of a sheet. */
export function Article({ blocks }: { blocks: readonly Block[] }) {
  return (
    // The page's scroll padding in app/globals.css has the room of what sticks to the top, so a heading adds little.
    <Prose measure="none" className="text-[1.0625rem]/[1.65] [&_:is(h2,h3)]:scroll-mt-2">
      <Blocks blocks={blocks} />
    </Prose>
  );
}
