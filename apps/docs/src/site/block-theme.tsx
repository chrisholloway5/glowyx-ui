"use client";

import { cn } from "cn";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "glowyx-ui";
import { Palette } from "lucide-react";
import { useEffect, useState } from "react";
import { themeSort } from "../content/kinds.ts";
import { loadRows } from "./search/rows";
import { loadTheme, ownTheme, showTheme, useVisitTheme } from "./theme/apply";

const OWN = { value: ownTheme.id, label: "Glowyx" };

/**
 * Dresses the template, and the site round it, in one of the themes. The list is fetched when somebody
 * reaches for it. The header has the way back too.
 */
export function ThemeChoice({ className }: { className?: string }) {
  const worn = useVisitTheme();
  const [themes, setThemes] = useState<readonly { value: string; label: string }[]>([]);
  const [failed, setFailed] = useState("");
  // The last choice counts, and not the file that arrives last.
  const [wanted, setWanted] = useState<string>();

  const load = () => {
    loadRows("themes").then(
      (rows) =>
        setThemes(
          rows
            .filter(([id]) => themeSort(id) === "theme" && id !== OWN.value)
            .map(([value, label]) => ({ value, label })),
        ),
      () => {},
    );
  };

  useEffect(() => {
    if (wanted === undefined) return;
    let gone = false;
    setFailed("");
    loadTheme(wanted).then(
      (theme) => {
        if (gone) return;
        showTheme(theme);
        setWanted(undefined);
      },
      () => {
        if (gone) return;
        setFailed("That theme couldn't be loaded. Try again.");
        setWanted(undefined);
      },
    );
    return () => {
      gone = true;
    };
  }, [wanted]);

  const value = wanted ?? worn?.id ?? OWN.value;
  // One from the theme maker, or one that is worn before the list is there.
  const other =
    worn && !themes.some((theme) => theme.value === worn.id)
      ? [{ value: worn.id, label: worn.title }]
      : [];
  const items = [OWN, ...other, ...themes];
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: whoever points at the field will want its list
    <div
      data-needs-script=""
      onPointerEnter={load}
      onFocus={load}
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      <Select items={items} value={value} onValueChange={(next) => next && setWanted(next)}>
        <SelectTrigger size="sm" aria-label="Theme" className="w-36 sm:w-48">
          <span className="flex min-w-0 gap-2">
            <span aria-hidden="true" className="text-muted-foreground max-sm:hidden">
              Theme
            </span>
            <Palette aria-hidden="true" className="size-4 self-center sm:hidden" />
            <SelectValue className="truncate" />
          </span>
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span role="status" className="text-sm empty:hidden">
        {failed}
      </span>
    </div>
  );
}
