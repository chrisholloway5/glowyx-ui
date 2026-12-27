import { articleDay } from "glowyx-ui";
import { addressOf, now, paper } from "@/content/paper";
import { type Writer, writerOf } from "@/content/writers";
import { articles, follow } from "./articles";
import { hasPicture, kept, markdownIn } from "./files";
import {
  type Block,
  isDay,
  MarkdownError,
  onlyText,
  readMarkdown,
  textOf,
  typeset,
} from "./markdown";

/** A letter that went out, from content/letters/<number>.md. The page and the mail are made of the same file. */
export interface SentLetter {
  number: number;
  subject: string;
  /** The day on which it went out. */
  sent: string;
  from: Writer;
  href: string;
  drawing?: string;
  drawingAlt: string;
  blocks: Block[];
  /** Its first words, which a mailbox shows beside the subject. */
  preview: string;
}

/** What mail programs have nothing for. */
function unfit(blocks: readonly Block[]): string | undefined {
  for (const block of blocks) {
    if (block.kind === "table") return "a table";
    if (block.kind === "code") return "a block of code";
    const found =
      block.kind === "list"
        ? unfit(block.items.flat())
        : block.kind === "note" || block.kind === "quote"
          ? unfit(block.inside)
          : undefined;
    if (found) return found;
  }
  return undefined;
}

/** The files of the pictures in a letter. */
export const picturesIn = (blocks: readonly Block[]): string[] =>
  blocks.flatMap((block) => (block.kind === "picture" ? block.src : []));

/** Every letter that has gone out, the newest first. */
export const letters = kept((): SentLetter[] => {
  const byName = new Map(articles().map((piece) => [piece.id, piece]));
  const today = articleDay(now, { timeZone: paper.timeZone });
  return markdownIn("content/letters")
    .map(({ name, file, source }): SentLetter => {
      const { head, lineOf, blocks, ...extras } = readMarkdown(source, file);
      onlyText(extras, file);
      const number = Number(name);
      if (!Number.isInteger(number) || number < 1) {
        throw new MarkdownError(
          file,
          1,
          "a letter's file has its number for a name, such as 42.md",
        );
      }
      const { subject, sent, from, picture, alt } = head;
      if (!subject || !sent || !from) {
        throw new MarkdownError(file, 2, "its head needs subject, sent and from");
      }
      const lineWith = (key: string) => lineOf[key] ?? 2;
      if (!isDay(sent)) {
        throw new MarkdownError(file, lineWith("sent"), "sent is a day, such as 2026-06-07");
      }
      const writer = writerOf(from);
      if (!writer) {
        throw new MarkdownError(file, lineWith("from"), `content/writers.ts has no ${from}`);
      }
      if (picture && !hasPicture(picture)) {
        throw new MarkdownError(
          file,
          lineWith("picture"),
          `public/pictures/${picture} isn't there`,
        );
      }
      const wrong = unfit(blocks);
      if (wrong) {
        throw new MarkdownError(
          file,
          1,
          `it has ${wrong}, which a mail can't show. Lead to a page that has it`,
        );
      }
      follow(blocks, { file, source }, byName);
      const words = textOf(blocks.filter(({ kind }) => kind === "paragraph").slice(0, 2));
      return {
        number,
        subject: typeset(subject),
        sent,
        from: writer,
        href: addressOf(`/letters/${number}`),
        ...(picture && { drawing: picture }),
        drawingAlt: typeset(alt ?? ""),
        blocks,
        preview: words.length > 140 ? `${words.slice(0, 140).replace(/\s+\S*$/, "")}…` : words,
      };
    })
    .filter(({ sent }) => sent <= today)
    .sort((a, b) => b.number - a.number);
});
