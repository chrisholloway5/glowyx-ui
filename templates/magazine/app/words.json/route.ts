import { articles } from "@/lib/articles";
import { textOf, wordsOf } from "@/lib/markdown";

export const dynamic = "force-static";

/** What stands in the pieces, by their names, for the search in the archive. It is fetched when somebody searches. */
export const GET = () =>
  Response.json(
    Object.fromEntries(
      articles().map(({ id, summary, blocks, notes, updates, corrections }) => [
        id,
        [
          summary,
          textOf(blocks),
          ...[...notes.values()].map(wordsOf),
          ...[...updates, ...corrections].map(({ inside }) => textOf(inside)),
        ].join(" "),
      ]),
    ),
  );
