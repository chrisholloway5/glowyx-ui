import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface FavoriteIconOwnProps extends StateIconOwnProps {
  /** What fills the chosen one: `"solid"` the icon's colour, `"soft"` a fifth of it. Default `"solid"`. */
  fill?: "solid" | "soft" | undefined;
}

export interface ThumbToggleIconOwnProps extends FavoriteIconOwnProps {
  /** Where the thumb points. Default `"up"`. */
  direction?: "up" | "down" | undefined;
}

type SvgProps = Omit<ComponentPropsWithoutRef<"svg">, "children" | "fill">;

export type HeartToggleIconProps = FavoriteIconOwnProps & SvgProps;
export type StarToggleIconProps = FavoriteIconOwnProps & SvgProps;
export type BookmarkToggleIconProps = FavoriteIconOwnProps & SvgProps;
export type ThumbToggleIconProps = ThumbToggleIconOwnProps & SvgProps;
export type PinToggleIconProps = FavoriteIconOwnProps & SvgProps;

/**
 * Being chosen is a small jump that ends where it began, and a transition can't do that: it needs two
 * different ends. So there are two, one inside the other. The first makes the icon smaller, the second
 * larger by as much a moment later and a little beyond. Together they are 1 before and after. An
 * animation would do it alone, but would play for every chosen icon when a page opens.
 * On the way back both end at once, which nobody sees.
 */
const jump = {
  away: "origin-center transition-[scale,rotate,translate] ease-out [scale:calc(1_-_var(--glowyx-icon-on)*0.15)] [transition-duration:calc(var(--glowyx-icon-on)*90ms)]",
  back: "origin-center transition-[scale,rotate,translate] ease-[cubic-bezier(0.34,2.7,0.64,1)] [scale:calc(1_+_var(--glowyx-icon-on)*0.17647)] [transition-delay:calc(var(--glowyx-icon-on)*90ms)] [transition-duration:calc(var(--glowyx-icon-on)*170ms)]",
};

/** Grows from its origin when chosen. On the way back it fades, and is small again once it is gone. */
const filling =
  "opacity-(--glowyx-icon-on) ease-out [transition-delay:calc(120ms_-_var(--glowyx-icon-on)*60ms),calc(var(--glowyx-icon-on)*60ms)] [transition-duration:calc(var(--glowyx-icon-on)*200ms),calc((1_-_var(--glowyx-icon-on))*120ms)] [transition-property:scale,opacity]";
const grows = "[scale:var(--glowyx-icon-on)]";

interface Drawing {
  slot: string;
  /** What is filled. It has an outline too. */
  shape: string;
  /** Lines that stay lines. */
  lines?: string | undefined;
  /** Where the fill starts, and how it grows. */
  from: string;
  /** What this icon does besides the jump: on the way there, on the way back, and to stay. */
  away?: string | undefined;
  back?: string | undefined;
  stays?: string | undefined;
  flipped?: boolean | undefined;
}

const FavoriteIcon = forwardRef<SVGSVGElement, FavoriteIconOwnProps & SvgProps & Drawing>(
  function FavoriteIcon(
    {
      slot,
      shape,
      lines,
      from,
      away,
      back,
      stays,
      flipped = false,
      on,
      size,
      weight,
      label,
      fill = "solid",
      className,
      ...props
    },
    ref,
  ) {
    const drawing: ReactNode = (
      <g data-slot={`${slot}-away`} className={cn(jump.away, away)}>
        <g data-slot={`${slot}-back`} className={cn(jump.back, back)}>
          <g data-slot={`${slot}-drawing`} className={stays}>
            <path
              data-slot={`${slot}-fill`}
              d={shape}
              fill="currentColor"
              fillOpacity={fill === "soft" ? 0.2 : undefined}
              stroke="none"
              className={cn(filling, from)}
            />
            <path data-slot={`${slot}-outline`} d={lines ? `${shape}${lines}` : shape} />
          </g>
        </g>
      </g>
    );
    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(slot, { on, size, weight, label }, className, props)}
        {...props}
      >
        {flipped ? <g transform="matrix(1 0 0 -1 0 24)">{drawing}</g> : drawing}
      </svg>
    );
  },
);

/** A heart that fills from its lower point. In a Toggle it needs no props: it follows `aria-pressed`. */
export const HeartToggleIcon = forwardRef<SVGSVGElement, HeartToggleIconProps>(
  function HeartToggleIcon(props, ref) {
    return (
      <FavoriteIcon
        ref={ref}
        {...props}
        slot="heart-toggle-icon"
        shape="M12 20.5C5.5 16.2 3 12.8 3 9.2a4.9 4.9 0 0 1 9-2.6 4.9 4.9 0 0 1 9 2.6c0 3.6-2.5 7-9 11.3z"
        from={cn("origin-[12px_20.5px]", grows)}
      />
    );
  },
);

/** A star that turns by one of its points, after which it looks as before, and fills from its middle. */
export const StarToggleIcon = forwardRef<SVGSVGElement, StarToggleIconProps>(
  function StarToggleIcon(props, ref) {
    return (
      <FavoriteIcon
        ref={ref}
        {...props}
        slot="star-toggle-icon"
        // Regular, or the turn would be seen afterwards. Its middle is a little below the icon's.
        shape="M12 3 14.91 8.9 21.42 9.84 16.71 14.43 17.82 20.91 12 17.85 6.18 20.91 7.29 14.43 2.58 9.84 9.09 8.9z"
        from={cn("origin-[12px_12.9px]", grows)}
        stays="origin-[12px_12.9px] transition-[rotate] ease-out [rotate:calc(var(--glowyx-icon-on)*72deg)] [transition-delay:calc((1_-_var(--glowyx-icon-on))*120ms)] [transition-duration:calc(var(--glowyx-icon-on)*260ms)]"
      />
    );
  },
);

/** A bookmark that fills from the top down. */
export const BookmarkToggleIcon = forwardRef<SVGSVGElement, BookmarkToggleIconProps>(
  function BookmarkToggleIcon(props, ref) {
    return (
      <FavoriteIcon
        ref={ref}
        {...props}
        slot="bookmark-toggle-icon"
        shape="M8 3h8a2 2 0 0 1 2 2v16l-6-4.2L6 21V5a2 2 0 0 1 2-2z"
        from="origin-[12px_3px] [scale:1_var(--glowyx-icon-on)]"
      />
    );
  },
);

/** A thumb, up or down, that leans back and comes forward. Its cuff stays empty, so it reads as a hand. */
export const ThumbToggleIcon = forwardRef<SVGSVGElement, ThumbToggleIconProps>(
  function ThumbToggleIcon({ direction = "up", ...props }, ref) {
    return (
      <FavoriteIcon
        ref={ref}
        {...props}
        slot="thumb-toggle-icon"
        shape="M7.5 11 11 3.5a2.6 2.6 0 0 1 3 2.6v3.4h4.9a2 2 0 0 1 2 2.3l-1.1 7a2 2 0 0 1-2 1.7H7.5z"
        lines="M7.5 11h-3A1.5 1.5 0 0 0 3 12.5V19a1.5 1.5 0 0 0 1.5 1.5h3"
        from={cn("origin-[13px_13px]", grows)}
        away="[rotate:calc(var(--glowyx-icon-on)*-12deg)]"
        back="[rotate:calc(var(--glowyx-icon-on)*12deg)]"
        // Turned over and not round, so that the cuff stays on its side.
        flipped={direction === "down"}
      />
    );
  },
);

/** A pin that leans until it is chosen, and then lifts, straightens and drops into its place. */
export const PinToggleIcon = forwardRef<SVGSVGElement, PinToggleIconProps>(
  function PinToggleIcon(props, ref) {
    return (
      <FavoriteIcon
        ref={ref}
        {...props}
        slot="pin-toggle-icon"
        shape="M9.5 3v6.2l-3.2 4.2a1 1 0 0 0 .8 1.6h9.8a1 1 0 0 0 .8-1.6l-3.2-4.2V3z"
        lines="M8 3h8M12 15v6"
        from={cn("origin-[12px_10px]", grows)}
        away="[translate:0_calc(var(--glowyx-icon-on)*-2px)]"
        back="[translate:0_calc(var(--glowyx-icon-on)*2px)]"
        stays="origin-center transition-[rotate,translate] ease-out [rotate:calc((1_-_var(--glowyx-icon-on))*45deg)] [transition-duration:calc(120ms_+_var(--glowyx-icon-on)*60ms)] [translate:calc((var(--glowyx-icon-on)_-_1)*1px)_calc((1_-_var(--glowyx-icon-on))*1px)]"
      />
    );
  },
);
