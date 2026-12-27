"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import {
  forwardRef,
  type ReactElement,
  type RefObject,
  type SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useBackground } from "../../hooks/use-background.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useRender } from "../../hooks/use-render.js";
import { cobalt } from "../../lib/glow.js";

/** From a full veil at `from` to none at `to`, slowly at both ends: a straight ramp has an edge that shows. */
const fade = (from: string, to: string) =>
  `#000 ${from},rgb(0 0 0/.84),rgb(0 0 0/.5),rgb(0 0 0/.16),#0000 ${to}`;
const masked = (image: string) => `{-webkit-mask-image:${image};mask-image:${image}}`;
const scrim = "[data-media-backdrop-scrim";

// The place of the words: a BackdropContent with its margins is 44rem wide.
const width = "var(--glowyx-media-backdrop-width,44rem)";
// On a phone with large text a line has room for two or three words, so they stand much higher.
const height = "var(--glowyx-media-backdrop-height,max(20rem,104rem - 400vw))";
// From the side of the box, or of a page that stands in the middle of a wider one.
const side = `(${width} + max(0px,50% - var(--glowyx-width-page,72rem)/2 - 2rem))`;
const along = (angle: number) =>
  masked(`linear-gradient(${angle}deg,${fade(`calc${side}`, `calc(${side}*1.7)`)})`);
// The oval round them is √2 times as wide and high, and .62 of this one are at full strength. The layer has
// its size, larger than the box if need be, because a gradient takes no max() in Chrome.
const beyond = (size: string) => `min(0px,50% - ${size}*1.15)`;

/** The page's own colour in one mode, and the light in the other. */
const paper = (inDark: string, inLight: string) =>
  `color-mix(in oklab,${inDark} calc(100%*var(--glow-dark,0)),${inLight})`;
const page = "var(--background,#fff)";

const styles = [
  // By hand, because a reset that a page brings may give its pictures a height of their own.
  "[data-media-backdrop-media]{position:absolute;inset:0}",
  "[data-media-backdrop-media] :is(picture,img,video,svg):not(svg *){position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;margin:0;object-fit:cover}",
  "[data-media-backdrop-media] *{object-position:inherit}",
  "[data-media-backdrop-media=muted]{filter:saturate(.5)}",
  "[data-media-backdrop-media=duotone]{filter:grayscale(1)}",
  // Larger than the box by two of the blur's radii, so that no pale edge shows.
  "[data-media-backdrop-media=blurred]{inset:-48px;filter:blur(24px)}",
  "[data-media-backdrop-film]{opacity:0;transition:opacity .7s}",
  "[data-media-backdrop-film=shown]{opacity:1}",
  // The dark of the picture takes the first colour and its light the second.
  `[data-media-backdrop-ink]{position:absolute;inset:0;mix-blend-mode:screen;background:${paper(page, cobalt)}}`,
  `[data-media-backdrop-ink=light]{mix-blend-mode:multiply;background:${paper(cobalt, page)}}`,
  `${scrim}]{position:absolute;inset:0;background:${page}}`,
  `${scrim}=bottom]${masked(`linear-gradient(0deg,${fade(`max(45%,${height})`, "100%")})`)}`,
  `${scrim}=center]{inset:${beyond(height)} ${beyond(width)}}`,
  `${scrim}=center]${masked(`radial-gradient(closest-side,${fade("62%", "100%")})`)}`,
  `${scrim}=vignette]${masked("radial-gradient(#0000 35%,rgb(0 0 0/.16),rgb(0 0 0/.5),rgb(0 0 0/.84),#000)")}`,
  `${scrim}=start]${along(90)}`,
  // After the other: `:where` counts for nothing, so the order decides.
  `${scrim}=start]:where(:dir(rtl),[dir=rtl],[dir=rtl] *)${along(270)}`,
].join("");

const strengths = { soft: 0.35, medium: 0.6, strong: 0.85 };

/** One film for some screens, or in one format. */
export interface MediaBackdropSource {
  /** The address of the film. */
  src: string;
  /** Its format, such as `"video/webm"`. A browser passes over one that it can't play. */
  type?: string | undefined;
  /** The screens that it is for, as a media query: `"(max-width: 40rem)"`. */
  media?: string | undefined;
}

export interface MediaBackdropOwnProps {
  /** The address of a silent film, which runs again and again. */
  src?: string | undefined;
  /** More films. The browser takes the first one that suits it, and `src` when none of them does. */
  sources?: readonly MediaBackdropSource[] | undefined;
  /** The address of the picture that stands until the film runs, and wherever it doesn't. */
  poster?: string | undefined;
  /** A picture without a film, or in place of `poster`: an `<img>`, a `<picture>`, or your framework's image component. */
  picture?: ReactElement | undefined;
  /**
   * Where the page's own colour lies over the picture, so that words can be read: all over, at the bottom,
   * at the side where a line begins, in the middle, or round the edge, which is no place for words.
   * `--glowyx-media-backdrop-width` and `-height` say how much room the words take. Default `"even"`.
   */
  scrim?: "none" | "even" | "bottom" | "start" | "center" | "vignette" | undefined;
  /**
   * How much of the picture it hides. Under `medium` text keeps a contrast of 4.5:1 over any picture, under
   * `strong` muted text does too, and under `soft` neither. Default `"medium"`.
   */
  scrimStrength?: "soft" | "medium" | "strong" | undefined;
  /** What becomes of its colours: half as strong, two colours of the theme, or nothing but light and colour. Default `"none"`. */
  treatment?: "none" | "muted" | "duotone" | "blurred" | undefined;
  /** Which part is seen where the box has another shape, as CSS writes an `object-position`. Default `"center"`. */
  position?: string | undefined;
  /** When the film is fetched: as it comes near the screen, or with the page, for the top of a page. Default `"visible"`. */
  load?: "visible" | "eager" | undefined;
  /** Holds the film where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
  /** Called when no film can be played. The picture stays. */
  onError?: ((event: SyntheticEvent<HTMLVideoElement>) => void) | undefined;
}

/** No children: it stands beside the words, and is hidden from screen readers. */
export type MediaBackdropProps = Omit<
  UseRenderComponentProps<"div">,
  "ref" | "children" | "onError"
> &
  MediaBackdropOwnProps;

/** Whether the visitor has asked the browser to save data. Only Chromium tells. */
const savesData = () =>
  (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

interface FilmProps extends Pick<MediaBackdropOwnProps, "onError"> {
  films: readonly MediaBackdropSource[];
  running: boolean;
}

/** A film that nobody sees before it runs: the picture below it stays when it can't. */
function Film({ films, running, onError }: FilmProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"waiting" | "shown" | "failed">("waiting");

  useEffect(() => {
    const film = ref.current;
    if (!film) return;
    // Before it plays: a phone starts nothing that could be heard, and an attribute comes too late.
    film.muted = true;
    film.defaultMuted = true;
    // Refused, as by a phone that saves power: nothing to tell, and the next time it may be allowed.
    if (running) film.play()?.catch(() => {});
    else film.pause();
  }, [running]);

  const fail = (event: SyntheticEvent<HTMLVideoElement>) => {
    const { target, currentTarget } = event;
    // React hands on what a <source> says. The browser tries them in turn, so the last one settles it.
    if (target !== currentTarget && target !== currentTarget.lastElementChild) return;
    setState("failed");
    onError?.(event);
  };

  if (state === "failed") return null;
  return (
    <video
      ref={ref as RefObject<HTMLVideoElement>}
      data-media-backdrop-film={state === "shown" ? "shown" : ""}
      // Firefox stops at every video with Tab.
      tabIndex={-1}
      muted
      loop
      playsInline
      disablePictureInPicture
      disableRemotePlayback
      preload="auto"
      onPlaying={() => setState("shown")}
      onError={fail}
    >
      {films.map(({ src, type, media }, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: other films make another video
        <source key={i} src={src} type={type} media={media} />
      ))}
    </video>
  );
}

/**
 * A picture or a silent film that fills its parent, below a veil of the page's own colour. Put it into a
 * BackdropLayer, or first into a parent with `className="relative isolate"`.
 */
export const MediaBackdrop = forwardRef<HTMLElement, MediaBackdropProps>(function MediaBackdrop(
  {
    src,
    sources = [],
    poster,
    picture,
    scrim = "even",
    scrimStrength = "medium",
    treatment = "none",
    position = "center",
    load = "visible",
    paused,
    onError,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const { ref, root, running, stopped, reduced } = useBackground({
    slug: "media-backdrop",
    count: 0,
    paused,
    className,
    style,
  });
  const films = src ? [...sources, { src }] : sources;

  const isNear = useInView(ref, { rootMargin: "50%", once: true });
  const isHydrated = useHydrated();
  // Once it is there it stays, also when it is stopped after that.
  const [wanted, setWanted] = useState(false);
  if (!wanted && isHydrated && (isNear || load === "eager") && !stopped && !savesData()) {
    setWanted(true);
  }

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, root, {
      children: (
        <>
          <div data-media-backdrop-media={treatment} style={{ objectPosition: position }}>
            {picture ??
              (poster && (
                <img
                  // Before the address: Firefox fetches at once what React 18 gives it in the other order.
                  loading={load === "eager" ? undefined : "lazy"}
                  src={poster}
                  alt=""
                  decoding="async"
                />
              ))}
            {wanted && !reduced && films.length > 0 && (
              <Film
                key={films.map((film) => film.src).join(" ")}
                films={films}
                running={running}
                onError={onError}
              />
            )}
          </div>
          {treatment === "duotone" && (
            <>
              <div data-media-backdrop-ink="dark" />
              <div data-media-backdrop-ink="light" />
            </>
          )}
          {scrim !== "none" && (
            <div
              data-media-backdrop-scrim={scrim}
              style={{ opacity: strengths[scrimStrength] ?? strengths.medium }}
            />
          )}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-media-backdrop", precedence: "default" }}>{styles}</style>
        </>
      ),
    }),
  });
});
