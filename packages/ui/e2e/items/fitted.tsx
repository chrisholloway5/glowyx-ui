import type { CSSProperties, ReactNode } from "react";

const boxes: Record<string, CSSProperties> = {
  float: { float: "left" },
  "inline-block": { display: "inline-block" },
  "fit-content": { width: "fit-content" },
  "flex item": {},
};

/**
 * Each of `ways` to write the same words in a piece, in boxes that are as wide as the words. Then the first
 * of them in the middle of a line, and the `plain` words there. `expectFitted` looks at it.
 */
export function FittedWords({ ways, plain }: { ways: ReactNode[]; plain: string }) {
  return (
    <>
      {Object.entries(boxes).map(([box, style]) => (
        <div key={box} style={{ display: box === "flex item" ? "flex" : "flow-root" }}>
          {[...ways, <span key="plain">{plain}</span>].map((words, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: they never change places
            <div key={i} data-fitted={`${box} ${i}`} style={style}>
              {words}
            </div>
          ))}
        </div>
      ))}
      {[ways[0], plain].map((words, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: they never change places
        <p key={i}>
          {words}
          <i data-after="">.</i>
        </p>
      ))}
    </>
  );
}
