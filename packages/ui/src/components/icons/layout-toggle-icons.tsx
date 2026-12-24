import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface SidebarToggleIconOwnProps extends StateIconOwnProps {
  /** Where the panel is. `start` and `end` follow the reading direction. Default `"start"`. */
  side?: "start" | "end" | "bottom" | undefined;
}

export interface FullscreenToggleIconOwnProps extends StateIconOwnProps {
  /** Four corners, or two arrows along the diagonal. Default `"corners"`. */
  kind?: "corners" | "arrows" | undefined;
}

type SvgProps = Omit<ComponentPropsWithoutRef<"svg">, "children">;

export type SidebarToggleIconProps = SidebarToggleIconOwnProps & SvgProps;
export type FullscreenToggleIconProps = FullscreenToggleIconOwnProps & SvgProps;
export type ViewToggleIconProps = StateIconOwnProps & SvgProps;
export type DensityToggleIconProps = StateIconOwnProps & SvgProps;
export type WrapToggleIconProps = StateIconOwnProps & SvgProps;

const Icon = forwardRef<
  SVGSVGElement,
  StateIconOwnProps & ComponentPropsWithoutRef<"svg"> & { slot: string }
>(function Icon({ slot, on, size, weight, label, className, ...props }, ref) {
  return (
    <svg
      ref={ref}
      {...stateIconProps(slot, { on, size, weight, label }, className, props)}
      {...props}
    />
  );
});

const moves = "transition-[translate] duration-200 ease-out";

/**
 * A line that draws itself, by `stroke-dasharray`, only while the icon is on. The round end of a line
 * of no length is a dot, so it is there from the moment it grows until it is gone again.
 */
const grows =
  "opacity-(--glowyx-icon-on) ease-out [transition-delay:0s,calc((1_-_var(--glowyx-icon-on))*200ms)] [transition-duration:200ms,1ms] [transition-property:stroke-dasharray,opacity]";

/** What moves is the edge of the panel. Closed it is a narrow strip, and open the panel is tinted. */
const panels = {
  beside: {
    d: "M10 4v16",
    line: "[translate:calc((var(--glowyx-icon-on)_-_1)*3.5px)]",
    area: "M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5z",
    fill: "origin-[3px_12px] [scale:calc(0.5_+_var(--glowyx-icon-on)*0.5)_1]",
  },
  bottom: {
    d: "M3 13h18",
    line: "[translate:0_calc((1_-_var(--glowyx-icon-on))*3.5px)]",
    area: "M3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5z",
    fill: "origin-[12px_20px] [scale:1_calc(0.5_+_var(--glowyx-icon-on)*0.5)]",
  },
};

/** A window with a panel at one side of it. On is open. */
export const SidebarToggleIcon = forwardRef<SVGSVGElement, SidebarToggleIconProps>(
  function SidebarToggleIcon({ side = "start", className, ...props }, ref) {
    const panel = panels[side === "bottom" ? "bottom" : "beside"];
    return (
      <Icon
        ref={ref}
        {...props}
        className={cn(side !== "bottom" && "rtl:-scale-x-100", className)}
        slot="sidebar-toggle-icon"
      >
        <g transform={side === "end" ? "matrix(-1 0 0 1 24 0)" : undefined}>
          <path
            data-slot="sidebar-toggle-icon-panel"
            d={panel.area}
            fill="currentColor"
            fillOpacity={0.2}
            stroke="none"
            className={cn(
              "opacity-(--glowyx-icon-on) transition-[scale,opacity] duration-200 ease-out",
              panel.fill,
            )}
          />
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path
            data-slot="sidebar-toggle-icon-edge"
            d={panel.d}
            className={cn(moves, panel.line)}
          />
        </g>
      </Icon>
    );
  },
);

/**
 * Each corner moves through the middle to the place across from it. There the same corner points
 * inwards, so nothing has to turn.
 */
const corners = [
  {
    d: "M3 8V5a2 2 0 0 1 2-2h3",
    way: "[translate:calc(var(--glowyx-icon-on)*13px)_calc(var(--glowyx-icon-on)*13px)]",
  },
  {
    d: "M16 3h3a2 2 0 0 1 2 2v3",
    way: "[translate:calc(var(--glowyx-icon-on)*-13px)_calc(var(--glowyx-icon-on)*13px)]",
  },
  {
    d: "M21 16v3a2 2 0 0 1-2 2h-3",
    way: "[translate:calc(var(--glowyx-icon-on)*-13px)_calc(var(--glowyx-icon-on)*-13px)]",
  },
  {
    d: "M8 21H5a2 2 0 0 1-2-2v-3",
    way: "[translate:calc(var(--glowyx-icon-on)*13px)_calc(var(--glowyx-icon-on)*-13px)]",
  },
];

/** The two heads change places in the same way. Their shafts are the same in both states. */
const heads = [
  {
    d: "M15 3h6v6",
    way: "[translate:calc(var(--glowyx-icon-on)*-11px)_calc(var(--glowyx-icon-on)*11px)]",
  },
  {
    d: "M9 21H3v-6",
    way: "[translate:calc(var(--glowyx-icon-on)*11px)_calc(var(--glowyx-icon-on)*-11px)]",
  },
];

/** Points outwards, and inwards while the whole screen is filled. */
export const FullscreenToggleIcon = forwardRef<SVGSVGElement, FullscreenToggleIconProps>(
  function FullscreenToggleIcon({ kind = "corners", ...props }, ref) {
    const arrows = kind === "arrows";
    return (
      <Icon ref={ref} {...props} slot="fullscreen-toggle-icon">
        {arrows && <path d="m14 10 7-7M10 14l-7 7" />}
        {(arrows ? heads : corners).map(({ d, way }) => (
          <path
            key={d}
            data-slot={`fullscreen-toggle-icon-${arrows ? "head" : "corner"}`}
            d={d}
            className={cn(moves, "duration-250", way)}
          />
        ))}
      </Icon>
    );
  },
);

/**
 * Half of a row, from the middle of the icon outwards, which goes on round the corner of a square. In
 * the list its beginning is drawn, in the grid its end.
 */
const unrolls =
  "transition-[stroke-dasharray,stroke-dashoffset] duration-200 ease-out [stroke-dasharray:calc(7.5px_+_var(--glowyx-icon-on)*0.86px)_40px] [stroke-dashoffset:calc(var(--glowyx-icon-on)*-3.5px)]";

/** Three rows of a list, which part in the middle and become the four squares of a grid. */
export const ViewToggleIcon = forwardRef<SVGSVGElement, ViewToggleIconProps>(
  function ViewToggleIcon(props, ref) {
    return (
      <Icon ref={ref} {...props} slot="view-toggle-icon">
        {[undefined, "matrix(1 0 0 -1 0 24)"].map((flip) => (
          // The upper half of the icon, and the same upside down.
          <g key={flip ?? "upper"} transform={flip}>
            <g
              data-slot="view-toggle-icon-half"
              className={cn(moves, "[translate:0_calc((1_-_var(--glowyx-icon-on))*2px)]")}
            >
              <path
                data-slot="view-toggle-icon-row"
                d="M12 3H4.5A1.5 1.5 0 0 0 3 4.5v2M12 3h7.5A1.5 1.5 0 0 1 21 4.5v2"
                className={unrolls}
              />
              {/* The middle row of the list is two rows of the grid. One of them alone is drawn. */}
              <g
                data-slot="view-toggle-icon-double"
                className={
                  flip &&
                  "opacity-(--glowyx-icon-on) transition-opacity duration-1 [transition-delay:calc((1_-_var(--glowyx-icon-on))*200ms)]"
                }
              >
                <path
                  data-slot="view-toggle-icon-row"
                  d="M12 10H4.5A1.5 1.5 0 0 1 3 8.5v-2M12 10h7.5A1.5 1.5 0 0 0 21 8.5v-2"
                  className={unrolls}
                />
              </g>
              <path
                data-slot="view-toggle-icon-side"
                d="M8.5 3A1.5 1.5 0 0 1 10 4.5v2M15.5 3A1.5 1.5 0 0 0 14 4.5v2M8.5 10A1.5 1.5 0 0 0 10 8.5v-2M15.5 10A1.5 1.5 0 0 1 14 8.5v-2"
                className={cn(grows, "[stroke-dasharray:calc(var(--glowyx-icon-on)*4.36px)_40px]")}
              />
            </g>
          </g>
        ))}
      </Icon>
    );
  },
);

/** The rows after the first, and how much further down each is while there is room. */
const rows = [
  { d: "M3 8h18", way: "[translate:0_calc((1_-_var(--glowyx-icon-on))*1.33px)]" },
  { d: "M3 12h18", way: "[translate:0_calc((1_-_var(--glowyx-icon-on))*2.67px)]" },
  { d: "M3 16h18", way: "[translate:0_calc((1_-_var(--glowyx-icon-on))*4px)]" },
];

/** Four rows with room between them, which move together so that a fifth finds its place. */
export const DensityToggleIcon = forwardRef<SVGSVGElement, DensityToggleIconProps>(
  function DensityToggleIcon(props, ref) {
    return (
      <Icon ref={ref} {...props} slot="density-toggle-icon">
        <path d="M3 4h18" />
        {rows.map(({ d, way }) => (
          <path key={d} data-slot="density-toggle-icon-row" d={d} className={cn(moves, way)} />
        ))}
        <path
          data-slot="density-toggle-icon-fifth"
          d="M3 20h18"
          className={cn(grows, "[stroke-dasharray:calc(var(--glowyx-icon-on)*18px)_40px]")}
        />
      </Icon>
    );
  },
);

/** A line that is too long. On, its end bends down and goes on in the next row. */
export const WrapToggleIcon = forwardRef<SVGSVGElement, WrapToggleIconProps>(
  function WrapToggleIcon({ className, ...props }, ref) {
    return (
      <Icon
        ref={ref}
        {...props}
        className={cn("rtl:-scale-x-100", className)}
        slot="wrap-toggle-icon"
      >
        <path d="M3 4.5h18M3 18.5h7" />
        <path
          data-slot="wrap-toggle-icon-line"
          d="M3 11.5h18"
          className="transition-[stroke-dasharray] duration-200 ease-out [stroke-dasharray:calc(18px_-_var(--glowyx-icon-on)*3.5px)_40px]"
        />
        <path
          data-slot="wrap-toggle-icon-bend"
          d="M17.5 11.5a3.5 3.5 0 0 1 0 7H14"
          className={cn(grows, "[stroke-dasharray:calc(var(--glowyx-icon-on)*14.5px)_40px]")}
        />
        <path
          data-slot="wrap-toggle-icon-head"
          d="M16.5 16 14 18.5l2.5 2.5"
          className="opacity-(--glowyx-icon-on) transition-[opacity,translate] duration-200 ease-out [translate:calc((1_-_var(--glowyx-icon-on))*3px)]"
        />
      </Icon>
    );
  },
);
