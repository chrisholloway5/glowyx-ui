import { type Article, articleDay, countText, sortArticles } from "glowyx-ui";
import { addressOf, now, paper } from "@/content/paper";
import { topicOf } from "@/content/topics";
import { writerOf } from "@/content/writers";
import { hasPicture, kept, markdownIn } from "./files";
import {
  type Block,
  type Extras,
  eachInline,
  isDay,
  isMoment,
  MarkdownError,
  readMarkdown,
  textOf,
  typeset,
  wordsOf,
} from "./markdown";

/*
 * The articles as their folder has them: content/articles/<name>.md. The name of a file is its address, so it
 * stays as it is once a piece is out.
 */

/** Where an article stands on the front page. Without a word it goes where its subject and its day put it. */
export type Place = "cover" | "lead" | "beside" | "opinion";
const PLACES: readonly string[] = ["cover", "lead", "beside", "opinion"] satisfies Place[];

export interface Piece extends Article, Extras {
  place?: Place;
  /** The name of its picture in public/pictures/. */
  drawing?: string;
  drawingAlt: string;
  caption?: string;
  credit?: string;
  blocks: Block[];
}

const KNOWN = [
  ...["title", "summary", "by", "topic", "published", "updated", "place"],
  ...["picture", "alt", "caption", "credit", "series", "part"],
];
const isDate = (text: string) => isDay(text) || isMoment(text);

/** The words of a list such as "ines, marta". */
const list = (text: string) => text.split(",").flatMap((word) => word.trim() || []);

function readPiece(name: string, file: string, source: string): Piece {
  // Its page has three parts with an address of their own.
  const taken = [name, `${name}-text`, `${name}-corrections`];
  const { head, lineOf, blocks, ...extras } = readMarkdown(source, file, taken);
  const stop = (key: string, what: string): never => {
    throw new MarkdownError(file, lineOf[key] ?? 2, what);
  };
  const { title, summary, by, topic, published, updated, place, picture, alt, series, part } = head;
  if (!title || !summary || !by || !topic || !published) {
    return stop("", "its head needs title, summary, by, topic and published");
  }
  const strange = Object.keys(head).find((key) => !KNOWN.includes(key));
  if (strange) stop(strange, `an article has ${KNOWN.join(", ")}, but no "${strange}"`);
  if (!/^[a-z\d]+(?:-[a-z\d]+)*$/.test(name)) {
    stop("", "its name becomes its address: small letters, numbers and - between the words");
  }
  if (summary.length < 41 || summary.length > 169) {
    stop("summary", `a summary has 41 to 169 letters, and this one ${summary.length}`);
  }
  for (const key of ["published", "updated"]) {
    const date = head[key];
    if (date && !isDate(date))
      stop(key, `${key} is a day or a moment: 2026-06-08 or 2026-06-08T07:30`);
  }
  if (updated && updated.slice(0, 10) < published.slice(0, 10))
    stop("updated", "nothing is changed before it has come out");
  if (place && !PLACES.includes(place))
    stop("place", `a place is ${PLACES.join(", ")}, and not ${place}`);
  if (picture && !hasPicture(picture)) stop("picture", `public/pictures/${picture} isn't there`);
  if (picture && !alt) stop("picture", "say with alt: what the picture shows");
  if (Boolean(series) !== Boolean(part))
    stop("series", "a series has its name and this part's number");
  if (part && !/^[1-9]\d?$/.test(part))
    stop("part", `a part is a number from 1 on, and not ${part}`);

  const words = countText(textOf(blocks), "words", paper.locale);
  return {
    id: name,
    href: addressOf(`/read/${name}`),
    title: typeset(title),
    summary: typeset(summary),
    topics: list(topic).map((id) => {
      const { name: label, href } = topicOf(id) ?? stop("topic", `content/topics.ts has no ${id}`);
      return { id, name: label, href };
    }),
    authors: list(by).map((id) => {
      const { name: whole, href } = writerOf(id) ?? stop("by", `content/writers.ts has no ${id}`);
      return { id, name: whole, href };
    }),
    published,
    words,
    drawingAlt: typeset(alt ?? ""),
    blocks,
    ...extras,
    ...(updated && { updated }),
    ...(place && { place: place as Place }),
    ...(picture && { drawing: picture }),
    ...(head.caption && { caption: typeset(head.caption) }),
    ...(head.credit && { credit: typeset(head.credit) }),
    ...(series && { series: { id: series, title: typeset(series), part: Number(part), parts: 0 } }),
  };
}

/** Makes addresses of the links that name a file, and stops at one that leads nowhere. */
export function follow(
  blocks: readonly Block[],
  { file, source, own }: { file: string; source: string; own?: Piece },
  byName: ReadonlyMap<string, Piece>,
): void {
  eachInline(blocks, (link) => {
    if (link.kind !== "link" || /^(?:https?:|mailto:|tel:)/.test(link.href)) return;
    const line = source.slice(0, source.indexOf(`](${link.href})`)).split("\n").length;
    const [path = "", place] = link.href.split("#");
    if (path.startsWith("/")) {
      link.href = addressOf(path as `/${string}`) + (place ? `#${place}` : "");
      return;
    }
    const other = path ? byName.get(path.replace(/\.md$/, "")) : own;
    if (!other) throw new MarkdownError(file, line, `the link to ${link.href} leads to no article`);
    if (place && !headingsOf(other).some(({ id }) => id === place)) {
      throw new MarkdownError(file, line, `${other.id}.md has no heading #${place}`);
    }
    link.href = (path ? other.href : "") + (place ? `#${place}` : "");
  });
}

/** Every article that is out, the newest first. One with a day in the future waits for a build on that day. */
export const articles = kept((): Piece[] => {
  const files = markdownIn("content/articles");
  const all = new Map(files.map(({ name, file, source }) => [name, readPiece(name, file, source)]));
  for (const { name, file, source } of files) {
    const own = all.get(name) as Piece;
    const texts = [
      own.blocks,
      ...[...own.corrections, ...own.updates].map(({ inside }) => inside),
      ...[...own.notes.values()].map((inside): Block[] => [{ kind: "paragraph", inside }]),
    ];
    for (const blocks of texts) follow(blocks, { file, source, own }, all);
  }
  const dayOf = (moment: string) => articleDay(moment, { timeZone: paper.timeZone });
  const isOut = ({ published }: Piece) => dayOf(published) <= dayOf(now);
  const out = sortArticles([...all.values()].filter(isOut), "newest", { timeZone: paper.timeZone });
  for (const { id, series } of out) {
    if (!series) continue;
    const others = out.flatMap((each) => (each.series?.id === series.id ? each : []));
    const twin = others.find((each) => each.id !== id && each.series?.part === series.part);
    if (twin) {
      const what = `${twin.id}.md is part ${series.part} of this series too`;
      throw new MarkdownError(`content/articles/${id}.md`, 2, what);
    }
    // One in the middle may wait for its day, or have none here.
    series.parts = Math.max(others.length, ...others.map((each) => each.series?.part ?? 0));
  }
  return out;
});

export const articleOf = (id: string) => articles().find((piece) => piece.id === id);

/** Those with this mark, the newest first. */
export const placedAt = (place: Place) => articles().filter((piece) => piece.place === place);

export const about = (topic: string) =>
  articles().filter(({ topics }) => topics.some(({ id }) => id === topic));

export const writtenBy = (writer: string) =>
  articles().filter(({ authors }) => authors.some(({ id }) => id === writer));

/** The parts of a series, from the first on. */
export const partsOf = (id: string) =>
  articles()
    .filter(({ series }) => series?.id === id)
    .sort((a, b) => (a.series?.part ?? 0) - (b.series?.part ?? 0));

/** The headings of an article, for the list beside its text. */
export const headingsOf = ({ blocks }: Pick<Piece, "blocks">) =>
  blocks.flatMap((block) =>
    block.kind === "heading"
      ? [{ id: block.id, label: wordsOf(block.inside), level: block.level }]
      : [],
  );

/** An article as a list needs it, without its text: what goes to the browser is no heavier than it has to be. */
export const inShort = ({
  id,
  href,
  title,
  summary,
  topics,
  authors,
  published,
  updated,
  words,
  series,
}: Piece): Article => ({
  id,
  href,
  title,
  summary,
  topics,
  authors,
  published,
  ...(updated && { updated }),
  ...(words && { words }),
  ...(series && { series }),
});

/** The latest mistake that was put right, with the piece that it was in. */
export function latestCorrection() {
  const [latest] = articles()
    .flatMap((piece) => piece.corrections.map((correction) => ({ piece, ...correction })))
    .sort((a, b) => b.date.localeCompare(a.date, "en"));
  return latest;
}
