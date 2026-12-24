import { PullQuote } from "glowyx-ui";

export default function PullQuoteBasic() {
  return (
    <article className="w-full max-w-prose space-y-4 leading-7">
      <p>
        The harbour office has one rule about storms, and it is older than the office. The gate only
        closes when the last boat is in. In February that was at ten past four in the morning.
      </p>
      <PullQuote>The gate only closes when the last boat is in.</PullQuote>
      <p>
        Nobody is paid for those hours. The two people on duty make soup, keep the radio on and
        write down each light that comes round the headland.
      </p>
    </article>
  );
}
