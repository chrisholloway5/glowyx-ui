"use client";

import { Button } from "glowyx-ui";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { codeColorVars } from "../code-colors";
import { CopyButton } from "../copy-button";
import { copyOf, type Printed, type Run } from "./print.ts";

/** What fits before the code folds. */
const LINES = 12;

function Ran({ run: [ink, text], lit }: { run: Run; lit: boolean }) {
  if (ink === "f" && !lit) return text;
  return (
    <span className={ink === "f" ? undefined : ink} data-lit={lit ? "" : undefined}>
      {text}
    </span>
  );
}

/** The code of what is on the stage. Long code opens on the component, without its imports and data. */
export function PanelCode({
  printed,
  last,
}: {
  printed: Printed;
  /** The control that was changed last, and how many changes there were: what it wrote lights up. */
  last: { key: string; count: number } | undefined;
}) {
  const pre = useRef<HTMLPreElement>(null);
  const [more, setMore] = useState({ above: false, below: true });
  const code = useMemo(() => copyOf(printed), [printed]);
  const lines = code.split("\n").length;
  // Decided once, by how the page opens: a change never folds or unfolds it.
  const [long] = useState(lines > LINES);
  const [open, setOpen] = useState(!long);
  const folded = long && !open;

  const look = () => {
    const box = pre.current;
    if (!box) return;
    const above = box.scrollTop > 4;
    const below = box.scrollTop + box.clientHeight < box.scrollHeight - 4;
    setMore((was) => (was.above === above && was.below === below ? was : { above, below }));
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: each change is looked for anew
  useLayoutEffect(() => {
    const box = pre.current;
    if (!box || !folded) return;
    const written = last && box.querySelector("[data-lit]");
    if (written) {
      const at = written.getBoundingClientRect();
      const view = box.getBoundingClientRect();
      // The box scrolls to it, never the page.
      if (at.top < view.top + 40 || at.bottom > view.bottom - 40) {
        box.scrollTop += at.top - view.top - view.height / 2;
      }
    }
    look();
  }, [folded, last, printed]);

  const draw = (runs: readonly Run[], from: number) =>
    runs.map((run, index) => {
      const lit = last !== undefined && run[2] === last.key;
      return (
        <Ran
          // A new element each time it is written, so that it lights up again.
          key={lit ? `${from + index}:${last.count}` : from + index}
          run={run}
          lit={lit}
        />
      );
    });
  const { runs, head } = printed;
  return (
    <div dir="ltr" style={codeColorVars} className="code relative bg-(--shiki-background)">
      {/* The strip for the Copy button is outside the part that scrolls, so no code runs under it. */}
      <div
        id="usage"
        data-panel-code=""
        data-folded={folded ? "" : undefined}
        data-above={folded && more.above ? "" : undefined}
        data-below={folded && more.below ? "" : undefined}
        className="relative pe-11 has-[pre:focus-visible]:ring-[3px] has-[pre:focus-visible]:ring-ring has-[pre:focus-visible]:ring-inset"
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset can't hold code as it stands */}
        <pre
          ref={pre}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls has to be reached by keyboard
          tabIndex={0}
          aria-label="Code"
          role="group"
          onScroll={folded ? look : undefined}
          className="max-sm:wrap-anywhere overflow-x-auto py-3.5 ps-4 font-mono text-code leading-relaxed focus-visible:outline-hidden max-sm:whitespace-pre-wrap"
        >
          <code>
            <span data-code-head="">{draw(runs.slice(0, head), 0)}</span>
            {draw(runs.slice(head), head)}
          </code>
        </pre>
      </div>
      <div data-needs-script="" className="contents">
        <CopyButton code={code} />
      </div>
      {long ? (
        <div data-needs-script="" data-panel-more="" className="px-2 pb-2">
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={open}
            aria-controls="usage"
            onClick={() => setOpen(!open)}
            className="text-muted-foreground hover:bg-background hover:text-foreground"
          >
            {open ? "Show fewer lines" : `Show all ${lines} lines`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
