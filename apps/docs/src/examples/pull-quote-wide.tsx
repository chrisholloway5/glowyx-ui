import { PullQuote } from "glowyx-ui";

export default function PullQuoteWide() {
  return (
    <div className="@container w-full">
      <article className="mx-auto max-w-md space-y-4 leading-7">
        <p>
          The last lamp on the coast road was switched off in October. For two weeks people wrote to
          the council. Then the first clear night came.
        </p>
        <PullQuote side="wide" size="lg" variant="lines">
          We had forgotten that the sky goes all the way down to the sea.
        </PullQuote>
        <p>
          The lamp is still there. The council has asked twice whether it should be switched on
          again, and twice the answer was no.
        </p>
      </article>
    </div>
  );
}
