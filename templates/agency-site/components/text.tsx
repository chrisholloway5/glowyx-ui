import { Link } from "glowyx-ui";
import { Fragment, type ReactNode } from "react";
import { addressOf } from "@/content/address";
import type { ContentFile } from "@/lib/files";
import { checkLinks } from "@/lib/links";
import type { Inline } from "@/lib/text";

/** The words of a text from content/, with what is strong, slanted or a link in them. */
export function Words({ of }: { of: readonly Inline[] }): ReactNode {
  return of.map((each, at) => {
    // biome-ignore-start lint/suspicious/noArrayIndexKey: parts of a sentence have no other name, and never move
    if (each.kind === "text") return <Fragment key={at}>{each.text}</Fragment>;
    const inside = <Words of={each.inside} />;
    if (each.kind === "strong") return <strong key={at}>{inside}</strong>;
    if (each.kind === "em") return <em key={at}>{inside}</em>;
    const isOwn = each.href.startsWith("/");
    return (
      <Link key={at} href={isOwn ? addressOf(each.href) : each.href}>
        {inside}
      </Link>
    );
    // biome-ignore-end lint/suspicious/noArrayIndexKey: as said above
  });
}

/** The paragraphs, headings and lists of a file in content/. */
export function Text({ file }: { file: ContentFile }) {
  checkLinks(file);
  return file.blocks.map((block) => {
    if (block.kind === "heading") {
      return (
        <h2
          key={block.line}
          id={block.id}
          className="mt-14 scroll-mt-8 text-balance font-semibold text-2xl/8 tracking-[-0.02em] first:mt-0"
        >
          {block.text}
        </h2>
      );
    }
    if (block.kind === "list") {
      return (
        <ul
          key={block.line}
          className="mt-5 max-w-[62ch] list-none font-serif border-border border-b p-0"
        >
          {block.items.map((item, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as in Words
            <li key={at} className="text-pretty border-border border-t py-3">
              <Words of={item} />
            </li>
          ))}
        </ul>
      );
    }
    if (block.kind === "quote") {
      return (
        <figure key={block.line} className="mt-8 max-w-[40ch]">
          <blockquote className="text-pretty text-2xl/8 italic">{block.text}</blockquote>
          {block.by.length > 0 && (
            <figcaption className="mt-3 text-muted-foreground text-sm/6">
              {block.by.join(", ")}
            </figcaption>
          )}
        </figure>
      );
    }
    return (
      <p key={block.line} className="mt-5 max-w-[62ch] text-pretty text-lg/8 first:mt-0">
        <Words of={block.inside} />
      </p>
    );
  });
}
