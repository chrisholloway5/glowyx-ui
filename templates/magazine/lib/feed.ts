import { addressOf, paper } from "@/content/paper";
import type { Piece } from "./articles";
import { toAtom } from "./feed-xml";
import { htmlOf } from "./html";
import { momentOf } from "./moments";

/** How many of the newest a feed holds. */
const MOST = 20;

const whole = (href: string) => new URL(href, paper.url).href;

/** A feed with whole articles, for whoever reads the paper without its pages. */
export function feedOf(
  pieces: readonly Piece[],
  { title, href, feed }: { title: string; href: string; feed: string },
): Response {
  const xml = toAtom({
    title,
    url: whole(href),
    feedUrl: whole(feed),
    author: paper.name,
    lang: paper.locale,
    entries: pieces.slice(0, MOST).map((piece) => ({
      // The address below the paper's own, so an article keeps its name if you put the site below a path.
      id: `${paper.url}/read/${piece.id}`,
      url: whole(piece.href),
      title: piece.title,
      published: momentOf(piece.published),
      updated: momentOf(piece.updates[0]?.time ?? piece.updated ?? piece.published),
      summary: piece.summary,
      html: `${piece.drawing ? `<p><img src="${addressOf(`/pictures/${piece.drawing}`)}" alt="${piece.drawingAlt.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"/></p>` : ""}${htmlOf(piece.blocks, piece.notes)}`,
      categories: piece.topics.map(({ name }) => name),
    })),
  });
  return new Response(xml, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}
