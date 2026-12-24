import { InlineList } from "glowyx-ui";

export default function InlineListFacts() {
  return (
    <article className="w-full max-w-sm">
      <h3 className="font-semibold text-lg">Pruning roses without fear</h3>
      <InlineList
        type="dot"
        className="mt-1 text-muted-foreground text-sm"
        items={[
          "4 min read",
          "Garden",
          <time key="date" dateTime="2026-02-14">
            14 February 2026
          </time>,
        ]}
      />
      <p className="mt-3 text-sm">
        Cut above a bud that faces outwards, and take the dead wood first. The rest is easier than
        it looks.
      </p>
    </article>
  );
}
