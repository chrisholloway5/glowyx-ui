import { addressOf } from "@/content/paper";
import { type Subject, topics } from "@/content/topics";
import { about, articleOf } from "./articles";

/** How many pieces stand on a page of a subject's list by date. */
export const PAGE_SIZE = 20;

/** What a subject has: its picks, its series, and how many pages the rest makes. */
export function contentsOf({ id, begin = [], parts = [] }: Subject) {
  const pieces = about(id);
  const find = (file: string) => {
    const piece = articleOf(file);
    if (!piece)
      throw new Error(`content/topics.ts: content/articles/ has no ${file}.md that is out`);
    return piece;
  };
  const picks = begin.map(({ file, why }) => ({ piece: find(file), why }));
  const series = parts.map(({ files, ...part }) => ({ ...part, pieces: files.map(find) }));
  const placed = new Set([
    ...picks.map(({ piece }) => piece.id),
    ...series.flatMap((part) => part.pieces.map((each) => each.id)),
  ]);
  const rest = pieces.filter((piece) => !placed.has(piece.id)).length;
  return { pieces, picks, series, pages: Math.max(1, Math.ceil(rest / PAGE_SIZE)) };
}

/** Each page of each subject: "boats", and "boats", "2" once a list is longer than a page. */
export const subjectPages = () =>
  topics.flatMap((topic) =>
    Array.from({ length: contentsOf(topic).pages }, (_, i) => ({
      topic,
      page: i + 1,
      href: i === 0 ? topic.href : addressOf(`/topics/${topic.id}/${i + 1}`),
    })),
  );
