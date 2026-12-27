"use client";

import { Button, useAnnounce, useItemList } from "glowyx-ui";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function UseItemListLineItems() {
  const lines = useItemList([
    { product: "Oak shelf", count: 2 },
    { product: "Wall bracket", count: 4 },
    { product: "Screws, box of 50", count: 1 },
  ]);
  const { announce, region } = useAnnounce();
  const rows = useRef(new Map<string, HTMLLIElement>());
  const addButton = useRef<HTMLButtonElement>(null);
  /** The row to focus after the next draw, or "" for the button that adds. */
  const [goTo, setGoTo] = useState<string | null>(null);

  useEffect(() => {
    if (goTo === null) return;
    const row = rows.current.get(goTo)?.querySelector<HTMLButtonElement>("[data-remove]");
    (row ?? addButton.current)?.focus();
    setGoTo(null);
  }, [goTo]);

  const remove = (at: number, key: string, product: string) => {
    const next = lines.items[at + 1] ?? lines.items[at - 1];
    lines.remove(key);
    setGoTo(next?.key ?? "");
    announce(`${product} removed`);
  };

  const move = (key: string, to: number, product: string) => {
    lines.move(key, to);
    announce(`${product} is number ${to + 1} of ${lines.items.length} now`);
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <ol className="flex flex-col gap-2" aria-label="Order">
        {lines.items.map(({ key, value }, at) => (
          <li
            key={key}
            ref={(row) => {
              if (row) rows.current.set(key, row);
              else rows.current.delete(key);
            }}
            className="flex flex-wrap items-center gap-1 rounded-md border border-border p-2"
          >
            <span className="min-w-0 flex-1 break-words">
              {value.count} × {value.product}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Move ${value.product} up`}
              disabled={at === 0}
              focusableWhenDisabled
              onClick={() => move(key, at - 1, value.product)}
            >
              <ArrowUp aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Move ${value.product} down`}
              disabled={at === lines.items.length - 1}
              focusableWhenDisabled
              onClick={() => move(key, at + 1, value.product)}
            >
              <ArrowDown aria-hidden="true" />
            </Button>
            <Button
              data-remove=""
              variant="ghost"
              size="icon"
              aria-label={`Remove ${value.product}`}
              onClick={() => remove(at, key, value.product)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ol>
      <Button
        ref={addButton}
        variant="outline"
        className="self-start"
        onClick={() => lines.add({ product: "Coat hook", count: 1 })}
      >
        Add a coat hook
      </Button>
      {region}
    </div>
  );
}
