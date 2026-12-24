"use client";

import { Button, Toggle, useStableCallback, useWhyRender, type WhyRenderChange } from "glowyx-ui";
import { memo, useMemo, useState } from "react";

interface RowProps {
  title: string;
  tags: { season: string };
  onOpen: () => void;
}

interface Line {
  text: string;
  changes: readonly WhyRenderChange[];
}

export default function UseWhyRenderBasic() {
  const [lines, setLines] = useState<Line[]>([]);
  const log = useStableCallback((text: string, changes: readonly WhyRenderChange[]) =>
    setLines((before) => [...before, { text, changes }].slice(-4)),
  );

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Recipes log={log} />
      <ol
        dir="ltr"
        className="dark flex min-h-48 flex-col gap-2 rounded-lg border border-border bg-background p-4 font-mono text-foreground text-xs"
      >
        {lines.map(({ text, changes }) => {
          const reasons = changes.length > 0;
          return (
            <li key={text} className="wrap-break-word">
              {reasons ? text.slice(0, text.indexOf(": ") + 1) : text}
              {changes.map((change) => (
                <span key={change.name} className="block ps-4">
                  <span className="text-primary">{change.name}</span>{" "}
                  <span className={change.kind === "same" ? "text-warning" : undefined}>
                    {change.text}
                  </span>
                </span>
              ))}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// memo keeps the panel's own new lines from rendering the list again.
const Recipes = memo(function Recipes({
  log,
}: {
  log: (text: string, changes: readonly WhyRenderChange[]) => void;
}) {
  const [title, setTitle] = useState("Leek soup");
  const [visits, setVisits] = useState(1);
  const [cured, setCured] = useState(false);

  const kept = useMemo(() => ({ season: "Winter" }), []);
  const open = useStableCallback(() => setVisits((before) => before + 1));

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => setTitle(title === "Leek soup" ? "Leek and potato soup" : "Leek soup")}
        >
          Change the title
        </Button>
        <Button variant="secondary" onClick={() => setVisits(visits + 1)}>
          Render the list
        </Button>
        <Toggle pressed={cured} onPressedChange={setCured}>
          Keep the objects
        </Toggle>
      </div>
      <Row
        title={title}
        tags={cured ? kept : { season: "Winter" }}
        onOpen={cured ? open : () => setVisits((before) => before + 1)}
        log={log}
      />
    </>
  );
});

const Row = memo(function Row({
  log,
  ...props
}: RowProps & { log: (text: string, changes: readonly WhyRenderChange[]) => void }) {
  // A log of its own, to show it on the page. Without one it writes to the console.
  useWhyRender("Row", props, { log });

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="min-w-0">
        <p className="wrap-break-word font-medium">{props.title}</p>
        <p className="text-muted-foreground text-sm">{props.tags.season}</p>
      </div>
      <Button variant="outline" size="sm" onClick={props.onOpen}>
        Open
      </Button>
    </div>
  );
});
