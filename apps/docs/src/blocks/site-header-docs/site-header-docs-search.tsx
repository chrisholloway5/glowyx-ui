"use client";

import { cn } from "cn";
import { buttonVariants, hotkeyAria, hotkeyParts, isApple, Kbd, useHotkey } from "glowyx-ui";
import { SearchIcon } from "lucide-react";
import { type ComponentType, useState, useSyncExternalStore } from "react";
import { labels as ourLabels, type SearchEntry } from "./site-header-docs-data";
import type { DocsPaletteProps } from "./site-header-docs-palette";

const never = () => () => {};
const isOther = () => false;

/** The keys of both systems lie on each other, so that nothing moves once the page knows which it is. */
function Keys() {
  const isMac = useSyncExternalStore(never, isApple, isOther);
  return (
    <span
      aria-hidden="true"
      // Where there is only a finger there are no keys to press.
      className="ms-auto grid shrink-0 justify-items-end ps-2 not-any-pointer-fine:hidden"
    >
      {(["other", "apple"] as const).map((system) => (
        <span
          key={system}
          // Ctrl stands before K in every language.
          dir="ltr"
          className={cn(
            "flex gap-1 [grid-area:1/1]",
            (system === "apple") !== isMac && "invisible",
          )}
        >
          {hotkeyParts("mod+k", system).map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
        </span>
      ))}
    </span>
  );
}

export interface DocsSearchProps {
  index: string | readonly SearchEntry[];
  /** The address of a page with all results, which is also the way without scripts. */
  results: string | null;
  /** Whether "/" opens it too. */
  slash: boolean;
  /** Only the words that aren't ours: functions can't come from a server. */
  labels: Partial<typeof ourLabels> | undefined;
}

/** A button that looks like a field, or on a phone like a sign. What it opens comes with the first press. */
export function DocsSearch({ index, results, slash, labels: ownLabels }: DocsSearchProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [isOpen, setIsOpen] = useState(false);
  const [Palette, setPalette] = useState<ComponentType<DocsPaletteProps>>();

  /** Whether it is there now. A new version of the site may have taken the file away. */
  const load = async () => {
    if (Palette) return true;
    try {
      const { DocsPalette } = await import("./site-header-docs-palette");
      setPalette(() => DocsPalette);
      return true;
    } catch {
      return false;
    }
  };
  const toggle = async () => {
    if (isOpen) return setIsOpen(false);
    if (await load()) setIsOpen(true);
    else if (results) window.location.assign(results);
  };
  useHotkey(["mod+k", ...(slash ? ["/"] : [])], () => void toggle(), { inDialogs: isOpen });

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-keyshortcuts={hotkeyAria("mod+k")}
        onClick={() => void toggle()}
        onPointerEnter={() => void load()}
        onFocus={() => void load()}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "min-w-0 justify-start gap-2 px-3 font-normal text-muted-foreground max-md:min-h-11 max-md:w-10 max-md:shrink-0 max-md:justify-center max-md:border-transparent max-md:bg-transparent max-md:px-0 max-md:shadow-none md:w-full noscript:hidden",
        )}
      >
        <SearchIcon aria-hidden="true" />
        <span className="truncate max-md:sr-only">{labels.search}</span>
        <span className="contents max-md:hidden">
          <Keys />
        </span>
      </button>
      {results && (
        <a
          href={results}
          className={cn(buttonVariants({ variant: "outline" }), "hidden noscript:inline-flex")}
        >
          <SearchIcon aria-hidden="true" />
          {labels.search}
        </a>
      )}
      {Palette && (
        <Palette
          open={isOpen}
          onOpenChange={setIsOpen}
          index={index}
          results={results}
          labels={labels}
        />
      )}
    </>
  );
}
