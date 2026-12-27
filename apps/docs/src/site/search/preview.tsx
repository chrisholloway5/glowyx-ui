import { type CSSProperties, useEffect, useState } from "react";
import { iconCategory } from "../../content/icon-word.ts";
import { loadFace } from "../fonts/load-face";
import { type Art, iconStyles } from "../icons/art";
import { loadIcon } from "../icons/load";
import { pictureSizes, pictureSrc } from "../picture-src";
import { useDark } from "../theme-toggle";
import { fetchAtRest, IconDrawing } from "./drawing";
import type { Entry } from "./entries";
import type { Texts } from "./rows";

const SAMPLE = "Aa Bb Cc 123";

/** A typeface in its own letters. A pairing has no name of a family, and keeps its picture. */
function Sample({ id, title }: { id: string; title: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    return fetchAtRest(
      () => loadFace(id, title + SAMPLE),
      () => setReady(true),
    );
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

function Shape({ art: { tone, stroke, fill } }: { art: Art }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-7"
    >
      {tone && (
        <path
          d={tone.d}
          opacity={tone.opacity}
          {...(tone.width
            ? { stroke: "currentColor", strokeWidth: tone.width }
            : { fill: "currentColor", fillRule: "evenodd" })}
        />
      )}
      {stroke && <path d={stroke.d} stroke="currentColor" strokeWidth={stroke.width} />}
      {fill && <path d={fill} fill="currentColor" fillRule="evenodd" />}
    </svg>
  );
}

/** A drawing, large in outline, and small in each of its styles. */
function Styles({ id, category }: { id: string; category: string }) {
  const [arts, setArts] = useState<readonly Art[]>();
  useEffect(() => {
    return fetchAtRest(
      () => loadIcon(id, iconCategory(category)),
      (icon) => setArts(iconStyles.map((style) => icon[style])),
    );
  }, [id, category]);
  return (
    <div>
      <div className="grid h-36 place-items-center">
        <IconDrawing id={id} category={category} className="size-20" />
      </div>
      <div className="flex h-14 items-center justify-around border-border border-t px-2">
        {arts?.map((art, at) => (
          <Shape key={iconStyles[at]} art={art} />
        ))}
      </div>
    </div>
  );
}

/** A picture of the piece in the page's mode. */
function Shot({ id, page }: { id: string; page: boolean }) {
  const dark = useDark();
  return (
    // biome-ignore lint/performance/noImgElement: a static export has nothing that makes other sizes
    <img
      key={id}
      src={pictureSrc(id, dark ? "dark" : "light", page ? 1280 : undefined)}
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
      <Styles id={id} category={tag} />
    ) : folder === "fonts" && tag !== "Pairing" ? (
      <Sample id={id} title={title} />
    ) : flags.includes("p") ? (
      <Shot id={id} page={folder === "blocks" || folder === "templates"} />
    ) : null;
  const text = folder === "icons" ? undefined : texts?.[id];
  const said = new Set([title.toLowerCase(), tag.toLowerCase()]);
  const others = words
    .split(", ")
    .filter((word) => word && !said.has(word.toLowerCase()))
    .slice(0, 6)
    .join(", ");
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
            <span className="text-foreground">Also found by</span> {others}
          </p>
        )}
      </div>
    </div>
  );
}
