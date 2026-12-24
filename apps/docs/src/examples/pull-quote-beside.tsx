import { PullQuote } from "glowyx-ui";

export default function PullQuoteBeside() {
  return (
    <article className="flow-root w-full max-w-2xl leading-7 [&>p:not(:first-child)]:mt-4">
      <p>
        For eleven years the bakery on Mill Street sold out by nine. People queued in the rain, and
        those at the end went home without bread. Then the owner did what everybody had advised
        against, and began to bake less.
      </p>
      <PullQuote side="end" variant="lines">
        We bake less, and nobody goes home without bread.
      </PullQuote>
      <p>
        The list of twenty loaves became a list of five. Each comes out of the oven three times a
        day, and what it says on the board at seven is still true at noon. We bake less, and nobody
        goes home without bread, she says, and it took a spreadsheet to believe it.
      </p>
      <p>
        The night shift is gone too. The first batch goes in at half past five, which is late for a
        baker and early for everybody else. Flour is ordered once a week instead of every day.
      </p>
      <p>
        What is left over goes to the school kitchen across the road. In the first month that was
        forty loaves. Last month it was three.
      </p>
    </article>
  );
}
