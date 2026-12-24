import { type CSSProperties, useEffect, useState } from "react";
import { loadFace } from "../fonts/load-face";
import { pictureSizes, pictureSrc } from "../picture-src";
import { useDark } from "../theme-toggle";
import { IconDrawing } from "./drawing";
import type { Entry } from "./entries";
import type { Texts } from "./rows";

const SAMPLE = "Aa Bb Cc 123";

/** A typeface in its own letters. A pairing has no name of a family, and keeps its picture. */
function Sample({ id, title }: { id: string; title: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let gone = false;
    setReady(false);
    loadFace(id, title + SAMPLE).then(
      () => {
        if (!gone) setReady(true);
      },
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [id, title]);
  const style: CSSProperties = { fontFamily: `"${title} Variable", "${title}"` };
  return (
    <div
      className="flex aspect-[8/5] flex-col justify-center gap-2 px-5 transition-opacity duration-150 data-[waiting]:opacity-0 motion-reduce:transition-none"
      data-waiting={ready ? undefined : ""}
      style={style}
    >
      <span className="line-clamp-2 text-3xl leading-tight">{title}</span>
      <span className="truncate text-lg text-muted-foreground">{SAMPLE}</span>
    </div>
  );
}

/** A picture of the piece in the page's mode. */
function Shot({ id, template }: { id: string; template: boolean }) {
  const dark = useDark();
  return (
    // biome-ignore lint/performance/noImgElement: a static export has nothing that makes other sizes
    <img
      key={id}
      src={pictureSrc(id, dark ? "dark" : "light", template ? 1280 : undefined)}
      alt=""
      {...pictureSizes.piece}
      decoding="async"
      className="aspect-[8/5] h-auto w-full object-cover"
    />
  );
}

/** What the row on which the arrow keys stand leads to, beside the list. All it says is in the row or on the page. */
export function Preview({ entry, texts }: { entry: Entry | undefined; texts: Texts | undefined }) {
  if (entry?.kind !== "hit") {
    return entry?.kind === "all" ? (
      <p className="text-balance p-5 text-muted-foreground text-sm">
        Opens the whole list, with the same words in its search field.
      </p>
    ) : null;
  }
  const { row, folder } = entry.hit;
  const [id, title, words, tag, flags] = row;
  const drawn =
    folder === "icons" ? (
      <div className="grid aspect-[8/5] place-items-center">
        <IconDrawing id={id} category={tag} className="size-24" />
      </div>
    ) : folder === "fonts" && tag !== "Pairing" ? (
      <Sample id={id} title={title} />
    ) : flags.includes("p") ? (
      <Shot id={id} template={folder === "blocks"} />
    ) : null;
  const text = folder === "icons" ? undefined : texts?.[id];
  const others = words.split(", ").filter(Boolean).slice(0, 6).join(", ");
  return (
    <div key={entry.id} className="flex flex-col gap-4 p-4">
      {drawn && (
        <div className="overflow-hidden rounded-lg border border-border bg-background text-foreground">
          {drawn}
        </div>
      )}
      <div className="flex flex-col gap-2 text-sm">
        <p className="flex items-baseline justify-between gap-3">
          <span className="font-semibold text-base text-foreground">{title}</span>
          <span className="shrink-0 text-muted-foreground text-xs">{tag}</span>
        </p>
        {text && <p className="text-pretty text-muted-foreground">{text}</p>}
        {others && (
          <p className="text-muted-foreground text-xs">
            <span className="text-foreground">Also called</span> {others}
          </p>
        )}
      </div>
    </div>
  );
}
