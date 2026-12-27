"use client";

import { FootnoteList, type FootnoteListProps } from "glowyx-ui";
import { labels } from "./article-page-words";

/** All notes, at the end of the text. The name of a way back is a function, which no server can send along. */
export function ArticlePageNotes({
  backLabel = labels.backToText,
  ...props
}: Omit<FootnoteListProps, "ref">) {
  return <FootnoteList backLabel={backLabel} {...props} />;
}
