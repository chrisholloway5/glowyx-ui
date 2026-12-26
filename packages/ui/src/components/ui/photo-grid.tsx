"use client";

import { cn } from "cn";
import { PlayIcon } from "lucide-react";
import {
  Children,
  type CSSProperties,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { layoutWriter, type RespondTo, type Responsive, stepsOf } from "../../lib/layout-props.js";
import { safeUrl } from "../../lib/safe-url.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { Checkbox } from "./checkbox.js";
import { Image } from "./image.js";
import {
  Lightbox,
  LightboxContent,
  type LightboxContentProps,
  type LightboxItem,
  LightboxTrigger,
} from "./lightbox.js";

/**
 * One photo. Its `width` and `height` give it its room before it is loaded; without them it counts as 3:2
 * and is cut to that. The grid draws its `thumbnail`, or `src` without one.
 */
export interface PhotoGridPhoto extends LightboxItem {
  /** What the selection calls it. Default its `src`. */
  id?: string | undefined;
  /** Where a press on it leads, such as a page of its own. */
  href?: string | undefined;
}

export interface PhotoGridOwnProps {
  /** The photos, in order. Or put a PhotoGridItem for each into it. Without any, nothing is drawn. */
  photos?: readonly PhotoGridPhoto[] | undefined;
  /** Names the list, and the lightbox. Default `"Photos"`. */
  label?: string | undefined;
  /** Rows of even height in which each photo keeps its shape, or squares. Default `"rows"`. */
  layout?: "rows" | "squares" | undefined;
  /**
   * The least height of a row, in px. Rows grow from there until they are full, at most to twice as much,
   * and the last one keeps it. With squares it is the least width of one, but three of them always fit
   * beside each other. Default 220.
   */
  rowHeight?: Responsive<number> | undefined;
  /** What the widths in `rowHeight` are widths of. Default `"screen"`. */
  respondTo?: RespondTo | undefined;
  /** The room between the photos, 4, 8 or 16px. Default `"sm"`. */
  gap?: "sm" | "md" | "lg" | undefined;
  /**
   * Where the captions are. `"overlay"` lays them on the photo while the pointer or the focus is there, and
   * always on a touch screen and where nothing can be pressed. Default `"none"`.
   */
  caption?: "none" | "below" | "overlay" | undefined;
  /** Opens them large in a Lightbox. An object chooses what that has. Default false. */
  lightbox?: boolean | LightboxContentProps | undefined;
  /**
   * Called with the number of the pressed photo, from 0. A photo with an `href` stays a link:
   * `event.preventDefault()` keeps the browser here, for a router.
   */
  onPhotoClick?: ((index: number, event: MouseEvent<HTMLElement>) => void) | undefined;
  /** Draws the picture, for an image component of your framework. It fills its room. */
  renderPhoto?:
    | ((photo: PhotoGridPhoto, state: { index: number; sizes: string }) => ReactNode)
    | undefined;
  /** How many of the first photos are loaded at once, and not on the way to them. Default 0. */
  eager?: number | undefined;
  /** Puts a checkbox on each photo. Default false. */
  selectable?: boolean | undefined;
  /** The `id`s of the selected photos, or their `src`, when you hold them yourself. */
  value?: readonly string[] | undefined;
  /** Those that are selected at first. */
  defaultValue?: readonly string[] | undefined;
  /** Called with all that are selected now. */
  onValueChange?: ((value: string[]) => void) | undefined;
  /** Sends the selected ones with a form, each under this name. */
  name?: string | undefined;
  /** What a photo without an `alt` is called. Default `"Photo 4"`. */
  photoLabel?: ((position: number) => string) | undefined;
  /** Names a photo's checkbox. Default `"Select A red hut"`. */
  selectLabel?: ((name: string) => string) | undefined;
  /** What a screen reader hears after a choice. Default `"3 photos selected"`. */
  countLabel?: ((count: number) => string) | undefined;
}
export type PhotoGridProps = PhotoGridOwnProps & Omit<PartProps<"div">, keyof PhotoGridOwnProps>;

/** What all photos have in common. It stays the same while photos are selected. */
interface Sheet {
  isSquares: boolean;
  caption: NonNullable<PhotoGridOwnProps["caption"]>;
  /** The greatest `rowHeight`, in px. */
  row: number;
  eager: number;
  /** So many that the browser may leave out those out of sight. */
  isLong: boolean;
  hasLightbox: boolean;
  hasPress: boolean;
  selectable: boolean;
  name: string | undefined;
  renderPhoto: PhotoGridOwnProps["renderPhoto"];
  press: (index: number, event: MouseEvent<HTMLElement>) => void;
  select: (photo: PhotoGridPhoto, isOn: boolean) => void;
}
const SheetContext = createContext<Sheet | null>(null);

interface Place {
  /** Its number among the photos, from 0. */
  at: number;
  isSelected: boolean;
  name: string;
  /** The name of its checkbox. */
  check: string;
}
/**
 * What one photo has for itself. As a text, so that a choice draws only the photos that it changes. Empty
 * where the grid can't see the photo.
 */
const PlaceContext = createContext("");

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

function warnOnce(message: string): void {
  try {
    if (warned.has(message) || process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  warned.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

const idOf = ({ id, src }: PhotoGridPhoto) => id ?? src;

/** Width by height: no tower and no strip. */
function ratioOf({ width, height }: PhotoGridPhoto): number {
  const ratio = Number(width) / Number(height);
  return ratio > 0 && Number.isFinite(ratio) ? Math.min(5, Math.max(9 / 16, ratio)) : 1.5;
}

export interface PhotoGridItemOwnProps {
  /** The photo. */
  photo: PhotoGridPhoto;
  /** What lies on it, such as a menu or a ring while it is uploaded. Place it with `absolute`. */
  children?: ReactNode | undefined;
}
export type PhotoGridItemProps = PhotoGridItemOwnProps & Omit<PartProps<"li">, "children">;

/** One photo of a PhotoGrid, to put something of your own on it. */
export const PhotoGridItem = forwardRef<HTMLElement, PhotoGridItemProps>(function PhotoGridItem(
  { photo, children, style, ...props },
  ref,
) {
  const sheet = useContext(SheetContext);
  if (!sheet) throw new Error("A PhotoGridItem goes inside a <PhotoGrid>.");
  const place = useContext(PlaceContext);
  const told: Partial<Place> = place ? JSON.parse(place) : {};
  const { at = 0, isSelected = false, name = photo.alt, check = photo.alt } = told;
  useEffect(() => {
    if (!place)
      warnOnce(
        "a PhotoGrid can't see a photo that stands in a component of your own, so it can't be selected and has no number. Give that component the same `photo` prop.",
      );
  }, [place]);
  const { isSquares, row, selectable, hasLightbox, hasPress } = sheet;
  const { src, alt, srcSet, thumbnail, type, poster, caption, href } = photo;
  const isVideo = type === "video";
  const ratio = isSquares ? 1 : ratioOf(photo);
  const sizes = `min(${isSquares ? 34 : 100}vw, ${Math.round(ratio * row * 1.3)}px)`;
  const link = href && safeUrl(href) ? href : undefined;
  const opens = hasLightbox || hasPress || link !== undefined;

  const picture = (
    <span
      data-slot="photo-grid-picture"
      className={cn(
        "absolute inset-0 block *:block *:size-full *:object-cover",
        selectable &&
          "transition-[clip-path] duration-150 [clip-path:inset(0_round_0)] motion-reduce:transition-none",
        isSelected && "[clip-path:inset(0.5rem_round_0.25rem)]",
      )}
    >
      {sheet.renderPhoto ? (
        sheet.renderPhoto(photo, { index: at, sizes })
      ) : (
        <Image
          src={thumbnail ?? (isVideo ? poster : src)}
          alt={alt}
          {...(srcSet && { srcSet, sizes })}
          loading={at < sheet.eager ? "eager" : "lazy"}
          shape="square"
          // The drawing of a missing picture would lie right under the sign of a video.
          fallback={isVideo ? null : undefined}
        />
      )}
    </span>
  );
  const opener = {
    "data-photo-grid-opener": "",
    "aria-label": alt ? undefined : name,
    // Under what lies on the photo, and over the ground of its frame.
    className:
      "absolute inset-0 -z-1 block size-full rounded-none border-0 bg-transparent p-0 text-inherit focus-visible:outline-hidden focus-visible:ring-0 focus-visible:ring-offset-0",
  };

  return usePart(
    "li",
    "photo-grid-item",
    cn(
      "m-0 box-border min-w-0 p-0",
      // Twice the ratio, since shares of less than 1 in all would leave a part of the row empty.
      !isSquares &&
        "max-w-full grow-[calc(2*var(--glowyx-photo-grid-ratio))] basis-[calc(var(--glowyx-photo-grid-ratio)*var(--glowyx-photo-grid-row))]",
    ),
    {
      ...props,
      style: { "--glowyx-photo-grid-ratio": ratio, ...style } as CSSProperties,
      children: (
        <>
          <div
            data-slot="photo-grid-frame"
            className={cn(
              "group/photo relative isolate box-border flex aspect-(--glowyx-photo-grid-ratio) min-h-0 w-full items-start overflow-clip rounded-(--glowyx-photo-grid-radius,--theme(--radius-sm))",
              // One photo that is alone in its row, since the next one is wide, would be a giant.
              !isSquares && "max-h-[calc(2*var(--glowyx-photo-grid-row))]",
              sheet.isLong && "[content-visibility:auto]",
              isSelected ? "bg-primary/15" : "bg-muted",
              // The rings are drawn over all that lies on the photo, since what is outside is cut off.
              "after:pointer-events-none after:absolute after:inset-0 after:z-1 after:rounded-[inherit]",
              isSelected && "after:border-2 after:border-primary",
              "has-[>[data-photo-grid-opener]:focus-visible]:after:border-(length:--glowyx-ring-width,3px) has-[>[data-photo-grid-opener]:focus-visible]:after:border-ring has-[>[data-photo-grid-opener]:focus-visible]:after:inset-ring-2 has-[>[data-photo-grid-opener]:focus-visible]:after:inset-ring-background",
            )}
          >
            {hasLightbox ? (
              <LightboxTrigger
                {...opener}
                index={at}
                onClick={hasPress ? (event) => sheet.press(at, event) : undefined}
              >
                {picture}
              </LightboxTrigger>
            ) : link ? (
              <a
                {...opener}
                data-slot="photo-grid-link"
                href={link}
                onClick={(event) => {
                  const { metaKey, ctrlKey, shiftKey, altKey } = event;
                  // A press with one of these opens it elsewhere.
                  if (!(metaKey || ctrlKey || shiftKey || altKey)) sheet.press(at, event);
                }}
              >
                {picture}
              </a>
            ) : hasPress ? (
              <button
                {...opener}
                type="button"
                data-slot="photo-grid-button"
                className={cn(opener.className, "cursor-(--glowyx-cursor-action,pointer)")}
                onClick={(event) => sheet.press(at, event)}
              >
                {picture}
              </button>
            ) : (
              <div data-slot="photo-grid-plain" className="absolute inset-0 -z-1">
                {picture}
              </div>
            )}
            {isVideo && (
              <span
                data-slot="photo-grid-video"
                className="dark pointer-events-none absolute inset-0 m-auto grid size-10 place-items-center rounded-full bg-background/70 text-foreground"
              >
                <PlayIcon
                  aria-hidden="true"
                  data-slot="photo-grid-video-icon"
                  className="size-1/2"
                />
              </span>
            )}
            {caption && sheet.caption === "overlay" && (
              <div
                data-slot="photo-grid-caption"
                className={cn(
                  "pointer-events-none absolute bg-linear-to-t from-black/80 via-[calc(100%-2rem)] via-black/60 to-transparent px-3 pt-8 pb-2 text-sm text-white print:opacity-100 [&_:is(a,button)]:pointer-events-auto",
                  isSelected ? "inset-x-2 bottom-2" : "inset-x-0 bottom-0",
                  (opens || selectable) &&
                    "opacity-0 transition-opacity duration-200 group-hover/photo:opacity-100 group-has-focus-visible/photo:opacity-100 pointer-coarse:opacity-100 motion-reduce:transition-none",
                )}
              >
                <div data-slot="photo-grid-caption-text" className="line-clamp-3 wrap-break-word">
                  {caption}
                </div>
              </div>
            )}
            {selectable && (
              <Checkbox
                aria-label={check}
                name={sheet.name}
                value={idOf(photo)}
                checked={isSelected}
                onCheckedChange={(isOn) => sheet.select(photo, isOn)}
                className={cn(
                  "m-2 size-5 cursor-(--glowyx-cursor-action,pointer) after:absolute",
                  // Where nothing opens, the whole photo is its area.
                  opens ? "relative after:-inset-2 pointer-coarse:after:-inset-3" : "after:inset-0",
                )}
              />
            )}
            {children}
          </div>
          {caption && sheet.caption === "below" && (
            <div
              data-slot="photo-grid-caption"
              className="mt-1.5 wrap-break-word text-muted-foreground text-sm"
            >
              {caption}
            </div>
          )}
        </>
      ),
    },
    ref,
    { "data-selected": isSelected ? "" : undefined },
  );
});

/** What stands in the list: a photo, or something else that somebody has put there. */
interface Piece {
  key: string;
  item: ReactNode;
  photo: PhotoGridPhoto | undefined;
}

function piecesOf(photos: readonly PhotoGridPhoto[]): Piece[] {
  const times = new Map<string, number>();
  return photos.map((photo) => {
    const id = idOf(photo);
    const time = times.get(id) ?? 0;
    times.set(id, time + 1);
    // The same photo may be there twice.
    return { key: time ? `${id} ${time}` : id, item: <PhotoGridItem photo={photo} />, photo };
  });
}

/** The children, out of their fragments. In each of those the keys begin anew, so its own goes before. */
function piecesIn(children: ReactNode, around = ""): Piece[] {
  return Children.toArray(children).flatMap((child, at) => {
    const element = unwrapElement(child);
    if (!isValidElement<{ children?: ReactNode; photo?: PhotoGridPhoto }>(element)) {
      return { key: `${around}${at}`, item: child, photo: undefined };
    }
    const key = `${around}${element.key}`;
    return element.type === Fragment
      ? piecesIn(element.props.children, key)
      : { key, item: child, photo: element.props.photo };
  });
}

const gaps = {
  sm: "[--glowyx-photo-grid-gap:--spacing(1)]",
  md: "[--glowyx-photo-grid-gap:--spacing(2)]",
  lg: "[--glowyx-photo-grid-gap:--spacing(4)]",
} as const;

const layouts = {
  // The room that is left in the last row goes to an empty item, so that its photos aren't stretched. Its
  // margin takes the gap back, or it would begin a row of its own below a full one.
  rows: "flex flex-wrap after:-ms-(--glowyx-photo-grid-gap) after:grow-[1000000] after:content-['']",
  squares:
    "grid grid-cols-[repeat(auto-fill,minmax(min(var(--glowyx-photo-grid-row),(100%-2*var(--glowyx-photo-grid-gap))/3),1fr))]",
} as const;

/** How many photos a page draws without leaving any out. */
const LONG = 60;
const ROW = 220;
const none: readonly string[] = [];
const isHeight = (value: number) => Number.isFinite(value) && value > 0;
const sameItems = (a: readonly string[], b: readonly string[]) => String(a) === String(b);

const nameOfPhoto = (position: number) => `Photo ${position}`;
const nameOfCheck = (name: string) => `Select ${name}`;
const nameOfCount = (count: number) => `${count} ${count === 1 ? "photo" : "photos"} selected`;

/**
 * Many photos in rows of even height, or as squares. The stylesheet alone lays them out, from their sizes,
 * so a server sends them where they stay.
 */
export const PhotoGrid = forwardRef<HTMLElement, PhotoGridProps>(function PhotoGrid(
  {
    photos: given,
    label = "Photos",
    layout = "rows",
    rowHeight,
    respondTo,
    gap = "sm",
    caption = "none",
    lightbox = false,
    onPhotoClick,
    renderPhoto,
    eager = 0,
    selectable = false,
    value: ownValue,
    defaultValue = none,
    onValueChange,
    name,
    photoLabel = nameOfPhoto,
    selectLabel = nameOfCheck,
    countLabel = nameOfCount,
    style: ownStyle,
    children,
    ...props
  },
  forwardedRef,
) {
  const pieces = useMemo(() => (given ? piecesOf(given) : piecesIn(children)), [given, children]);
  const photos = useMemo(() => pieces.flatMap(({ photo }) => photo ?? []), [pieces]);

  const { key, ref } = useFormReset<HTMLElement>(forwardedRef);
  const [value, setValue] = useResetValue(key, ownValue, defaultValue, sameItems);
  const selected = useMemo(() => new Set(value), [value]);
  const { announce, region } = useAnnounce();
  /** The photo that was pressed last, from which a run goes on. */
  const last = useRef<string | undefined>(undefined);
  /** Whether Shift was held at the press: a checkbox doesn't tell. */
  const isRun = useRef(false);
  const isNew = useRef(false);

  const select = useStableCallback((photo: PhotoGridPhoto, isOn: boolean) => {
    const id = idOf(photo);
    const ids = photos.map(idOf);
    const [from, to] = [ids.indexOf(last.current ?? id), ids.indexOf(id)];
    const run =
      isRun.current && from >= 0 ? ids.slice(Math.min(from, to), Math.max(from, to) + 1) : [id];
    const next = new Set(selected);
    for (const each of run) {
      if (isOn) next.add(each);
      else next.delete(each);
    }
    last.current = id;
    isNew.current = true;
    setValue([...next]);
    onValueChange?.([...next]);
  });
  useEffect(() => {
    if (isNew.current) announce(countLabel(value.length));
    isNew.current = false;
  }, [value, countLabel, announce]);

  const hasPress = onPhotoClick !== undefined;
  /** Apart from what it holds: an object that is a new one each time would draw all photos again. */
  const hasLightbox = Boolean(lightbox);
  const press = useStableCallback((index: number, event: MouseEvent<HTMLElement>) =>
    onPhotoClick?.(index, event),
  );
  const heights = stepsOf(rowHeight, (height) => (isHeight(height) ? height : undefined));
  const row = Math.max(0, ...Object.values(heights).map((height) => height ?? 0)) || ROW;
  const isLong = pieces.length > LONG;
  const sheet = useMemo<Sheet>(
    () => ({
      isSquares: layout === "squares",
      caption,
      row,
      eager,
      isLong,
      hasLightbox,
      hasPress,
      selectable,
      name,
      renderPhoto,
      press,
      select,
    }),
    [
      layout,
      caption,
      row,
      eager,
      isLong,
      hasLightbox,
      hasPress,
      selectable,
      name,
      renderPhoto,
      press,
      select,
    ],
  );

  const { classes, style, write } = layoutWriter(respondTo);
  const steps = stepsOf(rowHeight, (height) => (isHeight(height) ? `${height}px` : undefined));
  const hasRow = write("photo-grid-row", "", steps, `${ROW}px`);

  const hold = ({ shiftKey }: PointerEvent | KeyboardEvent) => {
    isRun.current = shiftKey;
  };
  let at = -1;
  const list = (
    <ul
      // Safari forgets that it is a list once the bullets are gone.
      // biome-ignore lint/a11y/noRedundantRoles: see above
      role="list"
      aria-label={label}
      data-slot="photo-grid-list"
      className={cn(
        "m-0 list-none gap-(--glowyx-photo-grid-gap) p-0",
        layouts[layout],
        // Shift and a press would mark the text between the two.
        selectable && "select-none",
      )}
      onPointerDownCapture={selectable ? hold : undefined}
      onKeyDownCapture={selectable ? hold : undefined}
    >
      {pieces.map(({ key, item, photo }) => {
        if (!photo) return <Fragment key={key}>{item}</Fragment>;
        at += 1;
        const name = photo.alt || photoLabel(at + 1);
        const place: Place = {
          at,
          isSelected: selectable && selected.has(idOf(photo)),
          name,
          check: selectable ? selectLabel(name) : "",
        };
        return (
          <PlaceContext.Provider key={key} value={JSON.stringify(place)}>
            {item}
          </PlaceContext.Provider>
        );
      })}
    </ul>
  );

  const root = usePart(
    "div",
    "photo-grid",
    cn("w-full min-w-0", gaps[gap], !hasRow && "[--glowyx-photo-grid-row:220px]", classes),
    {
      ...props,
      style: { ...style, ...ownStyle } as CSSProperties,
      children: (
        <SheetContext.Provider value={sheet}>
          {list}
          {selectable && region}
        </SheetContext.Provider>
      ),
    },
    ref,
    { "data-layout": layout, "data-gap": gap },
  );
  if (pieces.length === 0) return null;
  if (!hasLightbox) return root;
  return (
    <Lightbox items={photos} label={label}>
      {root}
      {typeof lightbox === "object" && <LightboxContent {...lightbox} />}
    </Lightbox>
  );
});
