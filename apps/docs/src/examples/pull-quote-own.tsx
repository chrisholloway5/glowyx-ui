import { PullQuote } from "glowyx-ui";

export default function PullQuoteOwn() {
  return (
    <article className="w-full max-w-prose space-y-4 leading-7">
      <p>
        The reading room opens at eight. Most seats are free until ten, and the ones by the window
        are gone by five past.
      </p>
      <PullQuote repeats={false} variant="mark" source="From the visitors' book, 14 March">
        I came for one book and stayed for the quiet.
      </PullQuote>
      <p>You don't need a card to read here, only to take something home.</p>
    </article>
  );
}
