import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode, useId } from "react";
import { iconWeights, type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface LevelIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * How much there is, from 0 to 1. Left out, `null` or not a number, nobody knows, and a question mark
   * says so.
   */
  level?: number | null | undefined;
}

export interface BatteryLevelIconOwnProps extends LevelIconOwnProps {
  /** Lays a bolt over the battery. It warns of nothing while it charges. Default `false`. */
  charging?: boolean | undefined;
  /**
   * At this level and below, the battery warns: in the colour of errors and with an exclamation mark.
   * `0` never warns. Default `0.2`.
   */
  low?: number | undefined;
  /** `vertical` stands the battery upright. Default `"horizontal"`. */
  orientation?: "horizontal" | "vertical" | undefined;
}

export interface SignalLevelIconOwnProps extends LevelIconOwnProps {
  /** Strikes the icon through, whatever the level. Default `false`. */
  off?: boolean | undefined;
  /** Lets the bars light up in turn, whatever the level. Pass `false` when it ends. Default `false`. */
  searching?: boolean | undefined;
  /** How many bars there are. Default `4`. */
  bars?: 3 | 4 | 5 | undefined;
}

export interface WifiLevelIconOwnProps extends Omit<SignalLevelIconOwnProps, "bars"> {
  /** How many arcs there are. Default `3`. */
  bars?: 2 | 3 | 4 | undefined;
}

type SvgProps = Omit<ComponentPropsWithoutRef<"svg">, "children" | "orientation">;

export type BatteryLevelIconProps = BatteryLevelIconOwnProps & SvgProps;
export type WifiLevelIconProps = WifiLevelIconOwnProps & SvgProps;
export type SignalLevelIconProps = SignalLevelIconOwnProps & SvgProps;

/** The level that can be drawn, or null for one that nobody knows. */
const known = (level: unknown) =>
  typeof level === "number" && Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : null;

const round = (units: number) => Math.round(units * 100) / 100;

/** So much wider are the lines of a mark where they are cut out: 1.25 units of air on each side. */
const air = 2.5;

/** Forced colours leave an svg its own colour, which their background may swallow. */
const alarm = "text-destructive forced-colors:text-inherit";

/** Marks are drawn round the middle of the icon and moved to their place from there. */
const mark = (shown: boolean, place: string) =>
  cn(
    "origin-center [transition-property:opacity,scale] duration-150 ease-out",
    place,
    shown ? "delay-75" : "opacity-0 [scale:0.6]",
  );

interface FrameProps extends Omit<StateIconOwnProps, "on">, SvgProps {
  slot: string;
  /** What lies over the drawing, with lines that are so many units wider where they are cut out of it. */
  marks: (wider: number) => ReactNode;
  children: ReactNode;
}

/** The svg, and the drawing that makes room for what lies over it. */
const Frame = forwardRef<SVGSVGElement, FrameProps>(function Frame(
  { slot, marks, size, weight, label, className, children, ...props },
  ref,
) {
  const mask = `${useId()}-mask`;
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
    <svg
      ref={ref}
      {...stateIconProps(slot, { on: true, size, weight, label }, className, props)}
      data-on={undefined}
      {...props}
    >
      {/* The room is cut out and not painted, so what is behind the icon shows in it. */}
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <path d="M0 0h24v24H0z" fill="#fff" stroke="none" />
        <g fill="#000" stroke="#000">
          {marks(air)}
        </g>
      </mask>
      <g mask={`url(#${mask})`}>{children}</g>
      <g fill="currentColor">{marks(0)}</g>
    </svg>
  );
});

const question = (slot: string, className: string, line: number, wider: number) => (
  <g data-slot={`${slot}-unknown`} className={className} strokeWidth={line + wider}>
    <path d="M9.8 9.4a2.2 2.2 0 1 1 3.3 1.9c-.7.5-1.1 1-1.1 1.8" fill="none" />
    <circle cx="12" cy="16.2" r="1.25" strokeWidth={wider} />
  </g>
);

/** For what begins where a line of text begins. */
const turned = "origin-center rtl:-scale-x-100";

/** A battery that fills. */
export const BatteryLevelIcon = forwardRef<SVGSVGElement, BatteryLevelIconProps>(
  function BatteryLevelIcon(
    {
      level: given,
      charging = false,
      low = 0.2,
      orientation = "horizontal",
      weight = "regular",
      ...props
    },
    ref,
  ) {
    const slot = "battery-level-icon";
    const level = known(given);
    const unknown = level === null;
    const warns = level !== null && level <= low && low > 0 && !charging;
    const line = iconWeights[weight];
    const upright = orientation === "vertical";
    // Upright, the case is narrow: there the marks are smaller, and stand above what is left.
    const middle = upright
      ? "[scale:0.85] [translate:0_1px]"
      : "[translate:-2px_0] rtl:[translate:2px_0]";

    // One unit of air between the line of the case and what it holds.
    const inset = line / 2 + 1;
    const room = 16 - 2 * inset;
    // At least a sliver above nothing, and a gap below full: people decide by it whether to look for a
    // charger.
    const reach =
      level === null || level === 1
        ? room
        : level === 0
          ? 0
          : Math.min(room - 1.5, Math.max(1.5, level * room));

    return (
      <Frame
        ref={ref}
        data-charging={charging ? "" : undefined}
        data-low={warns ? "" : undefined}
        data-unknown={unknown ? "" : undefined}
        {...props}
        slot={slot}
        weight={weight}
        marks={(wider) => (
          <>
            {/* At the end of the battery and not over its middle, where it would hide the level. */}
            <path
              data-slot={`${slot}-bolt`}
              d="M12.5 5.3 8.6 11.9a.75.75 0 0 0 .65 1.13h1.9l-.55 5.2c-.05.55.65.75.93.27l3.9-6.6a.75.75 0 0 0-.65-1.13h-1.9l.55-5.2c.05-.55-.65-.75-.93-.27z"
              strokeWidth={wider}
              className={mark(
                charging,
                upright ? "[translate:6px_2px]" : "[translate:7.6px_0] rtl:[translate:-7.6px_0]",
              )}
            />
            <g
              data-slot={`${slot}-warning`}
              className={cn(mark(warns, middle), warns && alarm)}
              strokeWidth={line + wider}
            >
              <path d="M12 7.2v5" />
              <circle cx="12" cy="16.2" r="1.25" strokeWidth={wider} />
            </g>
            {question(slot, mark(unknown && !charging, middle), line, wider)}
          </>
        )}
      >
        <g
          data-slot={`${slot}-case`}
          transform={upright ? "rotate(-90 12 12)" : undefined}
          className={upright ? undefined : turned}
        >
          <path d="M5 7h10a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3z" />
          <path
            data-slot={`${slot}-pole`}
            d="M22 10.75v2.5"
            className={cn("transition-opacity duration-150", charging && "opacity-0")}
          />
          <rect
            data-slot={`${slot}-fill`}
            x={2 + inset}
            y={7 + inset}
            height={10 - 2 * inset}
            rx="1.25"
            fill="currentColor"
            stroke="none"
            // Even and faint where it charges and nobody knows how much is in it.
            className={cn(
              "[transition:width_300ms_ease-out,opacity_150ms,color_150ms]",
              warns && alarm,
              unknown && (charging ? "opacity-25" : "opacity-0"),
            )}
            style={{ width: `${round(reach)}px` }}
          />
        </g>
      </Frame>
    );
  },
);

/** Drawn over the unlit bars, each a little after the one before it. */
const css = "@keyframes glowyx-level-icons-search{0%,75%,to{opacity:0}25%,45%{opacity:1}}";

interface BarsProps extends Omit<SignalLevelIconOwnProps, "bars">, SvgProps {
  slot: string;
  /** The bars from the smallest to the largest. */
  lines: string[];
  /** The radius of a dot that belongs to the first of them. */
  dot?: number | undefined;
  /** Turns the bars round in text that runs from right to left. */
  mirror?: true | undefined;
  /** Where the question mark finds room. */
  spot: string;
}

/** What a level of wireless and of mobile signal have in common. */
const Bars = forwardRef<SVGSVGElement, BarsProps>(function Bars(
  {
    slot,
    lines,
    dot,
    mirror,
    spot,
    level: given,
    off = false,
    searching,
    weight = "regular",
    ...props
  },
  ref,
) {
  const level = known(given);
  const line = iconWeights[weight];
  const searches = !off && searching === true;
  const unknown = !off && !searches && level === null;
  // A bar lights up as soon as the level reaches into it. The little that is taken off is for sums
  // such as 0.1 + 0.2, which are a little too large.
  const lit = off
    ? lines.length
    : searches || level === null
      ? 0
      : Math.ceil(level * lines.length - 1e-9);
  const bar = (index: number) => (
    <>
      <path d={lines[index]} />
      {index === 0 && dot !== undefined && (
        <circle cx="12" cy="18.75" r={dot} fill="currentColor" stroke="none" />
      )}
    </>
  );

  return (
    <>
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      {searching !== undefined && (
        <style {...{ href: "glowyx-level-icons", precedence: "default" }}>{css}</style>
      )}
      <Frame
        ref={ref}
        data-off={off ? "" : undefined}
        data-searching={searches ? "" : undefined}
        data-unknown={unknown ? "" : undefined}
        {...props}
        slot={slot}
        weight={weight}
        marks={(wider) => (
          <>
            <path
              data-slot={`${slot}-slash`}
              d="M3 3l18 18"
              pathLength={100}
              strokeWidth={line + (wider && wider + 1)}
              className={cn(
                mirror && turned,
                // It starts a little after the end of its pattern, or its round end would show as a dot.
                "transition-[stroke-dashoffset] duration-180 ease-out [stroke-dasharray:100px_200px]",
                off ? "[stroke-dashoffset:0px]" : "[stroke-dashoffset:101px]",
              )}
            />
            {question(slot, mark(unknown, spot), line, wider)}
          </>
        )}
      >
        <g data-slot={`${slot}-bars`} className={mirror && turned}>
          {lines.map((d, index) => (
            <g
              key={d}
              data-slot={`${slot}-bar`}
              className={cn("transition-opacity duration-150", index >= lit && "opacity-25")}
              // They come on from the smallest to the largest, and go out the other way round.
              style={{
                transitionDelay: `${(index < lit ? index : lines.length - 1 - index) * 50}ms`,
              }}
            >
              {bar(index)}
            </g>
          ))}
          {searching !== undefined && (
            // A layer of its own, held and faded out when the search ends: a bar that loses its
            // animation would jump.
            <g
              data-slot={`${slot}-search`}
              className={cn("transition-opacity duration-200", !searches && "opacity-0")}
            >
              {lines.map((d, index) => (
                <g
                  key={d}
                  data-slot={`${slot}-wave`}
                  // With reduced motion it stands still, at half strength over the unlit bar.
                  className="opacity-33 motion-safe:[animation:glowyx-level-icons-search_1.6s_ease-in-out_infinite_backwards]"
                  style={{
                    animationDelay: `${round(index * 0.2)}s`,
                    animationPlayState: searches ? "running" : "paused",
                  }}
                >
                  {bar(index)}
                </g>
              ))}
            </g>
          )}
        </g>
      </Frame>
    </>
  );
});

/** A number of bars that can be drawn, from whatever plain JavaScript passes. */
const between = (bars: number, least: number, most: number, usual: number) =>
  Number.isFinite(bars) ? Math.min(most, Math.max(least, Math.round(bars))) : usual;

/** Arcs over a dot, for a wireless network. */
export const WifiLevelIcon = forwardRef<SVGSVGElement, WifiLevelIconProps>(function WifiLevelIcon(
  { bars = 3, ...props },
  ref,
) {
  const count = between(bars, 2, 4, 3);
  return (
    <Bars
      ref={ref}
      {...props}
      slot="wifi-level-icon"
      dot={iconWeights[props.weight ?? "regular"] / 2 + 0.5}
      spot="[translate:6.5px_4px] rtl:[translate:-6.5px_4px]"
      lines={Array.from({ length: count }, (_, index) => {
        const radius = round(0.75 + (13.5 * (index + 1)) / count);
        // Each spans 84 degrees, whatever their number.
        const side = round(radius * 0.669);
        return `M${round(12 - side)} ${round(18.75 - radius * 0.743)}a${radius} ${radius} 0 0 1 ${2 * side} 0`;
      })}
    />
  );
});

/** Bars that grow, for a mobile network. */
export const SignalLevelIcon = forwardRef<SVGSVGElement, SignalLevelIconProps>(
  function SignalLevelIcon({ bars = 4, ...props }, ref) {
    const count = between(bars, 3, 5, 4);
    const step = Math.min(6, 16 / (count - 1));
    return (
      <Bars
        ref={ref}
        {...props}
        slot="signal-level-icon"
        mirror
        spot="[translate:-5.5px_-4.5px] rtl:[translate:5.5px_-4.5px]"
        lines={Array.from(
          { length: count },
          (_, index) =>
            `M${round(12 + (index - (count - 1) / 2) * step)} 20V${round(16 - (12 * index) / (count - 1))}`,
        )}
      />
    );
  },
);
