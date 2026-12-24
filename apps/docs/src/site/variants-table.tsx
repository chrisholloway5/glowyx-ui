"use client";

import { Button } from "glowyx-ui";
import { type ComponentType, useId, useState } from "react";
import type { Variants } from "../content/item.ts";
import { type Combination, combinationName, combinations } from "../content/variants.ts";
import { SubHeading } from "./prose";

export interface VariantsTableProps {
  variants: Variants;
  /** Gets the component that draws one combination. */
  load: () => Promise<{ default: ComponentType<never> }>;
}

type State = "closed" | "loading" | "failed" | "open";

/** The combinations by the value of their first axis, or all together when there is one axis. */
function groupsOf(variants: Variants): { name?: string; shown: Combination[] }[] {
  const all = combinations(variants);
  const [first, second] = Object.keys(variants.axes);
  if (first === undefined || second === undefined) return [{ shown: all }];
  return (variants.axes[first] ?? []).flatMap((value) => {
    const shown = all.filter((combination) => combination[first] === value);
    return shown.length > 0 ? [{ name: combinationName({ [first]: value }), shown }] : [];
  });
}

/** What tells a combination from the others in its list. */
function nameIn(name: string | undefined, combination: Combination): string {
  return combinationName(
    name ? Object.fromEntries(Object.entries(combination).slice(1)) : combination,
  );
}

function VariantsList({
  label,
  shown,
  Drawing,
}: {
  label?: string;
  shown: readonly Combination[];
  Drawing: ComponentType<Combination>;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-5">
      {label ? (
        <SubHeading>
          <span id={id}>{label}</span>
        </SubHeading>
      ) : null}
      <ul
        aria-labelledby={label ? id : undefined}
        className="flex flex-wrap items-end gap-x-8 gap-y-7"
      >
        {shown.map((combination) => {
          const name = nameIn(label, combination);
          return (
            <li key={name} className="flex min-w-0 max-w-full flex-col items-start gap-2">
              <Drawing {...combination} />
              <span className="text-muted-foreground text-xs">{name}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Every combination of a piece's looks, behind a button: hundreds of them would slow a page down
 * for people who came for something else. Their code is loaded with the first press.
 */
export function VariantsTable({ variants, load }: VariantsTableProps) {
  const id = useId();
  const [state, setState] = useState<State>("closed");
  const [drawing, setDrawing] = useState<{ Drawing: ComponentType<Combination> }>();

  async function open() {
    if (drawing) {
      setState("open");
      return;
    }
    setState("loading");
    try {
      // Its props are the piece's own axes, which only its own file can name.
      const { default: loaded } = (await load()) as { default: ComponentType<Combination> };
      setDrawing({ Drawing: loaded });
      setState("open");
    } catch {
      setState("failed");
    }
  }

  const label = {
    closed: `Show all ${combinations(variants).length} variants`,
    loading: "Loading the variants",
    failed: "Try again",
    open: "Hide the variants",
  }[state];

  return (
    <div className="flex flex-col gap-6">
      <Button
        variant="outline"
        className="h-auto min-h-10 max-w-full self-start whitespace-normal py-2"
        aria-expanded={state === "open"}
        aria-controls={state === "open" ? id : undefined}
        loading={state === "loading"}
        onClick={() => (state === "open" ? setState("closed") : open())}
      >
        {label}
      </Button>
      {state === "failed" ? (
        <p role="alert">The variants couldn't be loaded. Check your connection.</p>
      ) : null}
      {state === "open" && drawing ? (
        <div id={id} className="flex flex-col gap-10">
          {groupsOf(variants).map(({ name, shown }) => (
            <VariantsList key={name ?? ""} label={name} shown={shown} Drawing={drawing.Drawing} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
