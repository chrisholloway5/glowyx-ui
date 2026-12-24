import type { ElementContext } from "axe-core";
import { few } from "./describe.ts";

/** What axe finds against WCAG 2.2 AA, `target-size` included, which it leaves off by itself. */
export async function axeProblems(context: ElementContext = document): Promise<string[]> {
  const { default: axe } = await import("axe-core");
  const { violations } = await axe.run(context, {
    runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    rules: { "target-size": { enabled: true } },
    resultTypes: ["violations"],
  });
  return violations.flatMap(({ id, nodes }) =>
    few(
      nodes.map(({ target, failureSummary }) => {
        const why = (failureSummary ?? "")
          .split("\n")
          .slice(1)
          .map((line) => line.trim());
        return `${id}: ${target.join(" ")}: ${why.join("; ")}`;
      }),
      6,
    ),
  );
}
