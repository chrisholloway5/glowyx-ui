import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface LockToggleIconOwnProps extends StateIconOwnProps {
  /** Draws a keyhole. Default `false`. */
  keyhole?: boolean | undefined;
}

export interface SheetToggleIconOwnProps extends StateIconOwnProps {
  /** Shows a sheet of paper inside while it is open. Default `false`. */
  filled?: boolean | undefined;
}

type SvgProps = Omit<ComponentPropsWithoutRef<"svg">, "children">;

export type LockToggleIconProps = LockToggleIconOwnProps & SvgProps;
export type FolderToggleIconProps = SheetToggleIconOwnProps & SvgProps;
export type MailToggleIconProps = SheetToggleIconOwnProps & SvgProps;
export type BoxToggleIconProps = StateIconOwnProps & SvgProps;
export type BookToggleIconProps = StateIconOwnProps & SvgProps;
export type LinkToggleIconProps = StateIconOwnProps & SvgProps;
export type PlugToggleIconProps = StateIconOwnProps & SvgProps;
export type PhoneToggleIconProps = StateIconOwnProps & SvgProps;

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

/** What only the closed thing has, and what only the open one has. */
const goes = "opacity-[calc(1_-_var(--glowyx-icon-on))] transition-opacity duration-120 ease-out";
const comes =
  "opacity-(--glowyx-icon-on) [transition-property:opacity,transform,translate,scale] duration-200 ease-out";

/**
 * A lid that lies on another line while closed, where a half-clear colour would show the two. So it is
 * there only from the moment it lifts until it lies down again.
 */
const lid =
  "opacity-(--glowyx-icon-on) ease-out [transition-delay:0s,0s,calc((1_-_var(--glowyx-icon-on))*200ms)] [transition-duration:200ms,200ms,1ms] [transition-property:rotate,scale,opacity]";

/** A padlock. Its shackle lifts, and turns round the foot that stays in the lock. */
export const LockToggleIcon = forwardRef<SVGSVGElement, LockToggleIconProps>(
  function LockToggleIcon({ keyhole = false, ...props }, ref) {
    return (
      <Icon ref={ref} {...props} slot="lock-toggle-icon">
        {/* The foot is 2 units longer than what shows of it closed. As much more of it is drawn as the
            shackle lifts, so its end stays where it is. The curve goes a little too far: a small give. */}
        <path
          data-slot="lock-toggle-icon-shackle"
          d="M16 12V9a4 4 0 0 0-8 0v5"
          className="origin-[8px_14px] duration-200 ease-[cubic-bezier(0.34,1.4,0.64,1)] [rotate:calc(var(--glowyx-icon-on)*-18deg)] [stroke-dasharray:calc(18.57px_+_var(--glowyx-icon-on)*2px)_40px] [transition-property:rotate,translate,stroke-dasharray] [translate:0_calc(var(--glowyx-icon-on)*-2px)]"
        />
        <rect x="5" y="12" width="14" height="9" rx="2" />
        {keyhole && <path data-slot="lock-toggle-icon-keyhole" d="M12 15.75v1.5" />}
      </Icon>
    );
  },
);

/** A folder whose front leans towards you. */
export const FolderToggleIcon = forwardRef<SVGSVGElement, FolderToggleIconProps>(
  function FolderToggleIcon({ filled = false, className, ...props }, ref) {
    return (
      <Icon
        ref={ref}
        {...props}
        className={cn("rtl:-scale-x-100", className)}
        slot="folder-toggle-icon"
      >
        <path d="M5 19.5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2h1.5M17.5 7.5a2 2 0 0 1 2 2V11" />
        {/* The part of the back that the sheet hides. */}
        <path
          data-slot="folder-toggle-icon-back"
          d="M6.5 4.5h1.9a2 2 0 0 1 1.6.8l1.7 2.2h5.8"
          className={filled ? goes : undefined}
        />
        <path
          data-slot="folder-toggle-icon-side"
          d="M19.5 11v6.5a2 2 0 0 1-2 2H5"
          className={goes}
        />
        {filled && (
          <path
            data-slot="folder-toggle-icon-sheet"
            d="M6.5 11V3.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1V11M10.5 6.75h3"
            className={cn(comes, "[translate:0_calc((1_-_var(--glowyx-icon-on))*5px)]")}
          />
        )}
        {/* Closed it would stand upright and as high as the back. */}
        <path
          data-slot="folder-toggle-icon-front"
          d="m3.7 18.9 2.5-6.6A2 2 0 0 1 8.1 11h11.5a1.4 1.4 0 0 1 1.3 1.9l-2 5.3a2 2 0 0 1-1.9 1.3H5"
          className={cn(
            comes,
            "origin-[5px_19.5px] [scale:1_calc(1.4_-_var(--glowyx-icon-on)*0.4)] [transform:skewX(calc((1_-_var(--glowyx-icon-on))*20deg))]",
          )}
        />
      </Icon>
    );
  },
);

/** A letter, for read and unread. */
export const MailToggleIcon = forwardRef<SVGSVGElement, MailToggleIconProps>(
  function MailToggleIcon({ filled = false, ...props }, ref) {
    return (
      <Icon ref={ref} {...props} slot="mail-toggle-icon">
        {/* The whole letter moves down as its flap goes up, or it would leave the icon's box. */}
        <g
          data-slot="mail-toggle-icon-letter"
          className="transition-[translate] duration-200 ease-out [translate:0_calc(var(--glowyx-icon-on)*2.5px)]"
        >
          <path d="M3.59 6.09A2 2 0 0 0 3 7.5v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9a2 2 0 0 0-.59-1.41L12 11.7z" />
          <path
            data-slot="mail-toggle-icon-edge"
            d="M3.59 6.09A2 2 0 0 1 5 5.5h14a2 2 0 0 1 1.41.59"
            className={goes}
          />
          <path
            data-slot="mail-toggle-icon-flap"
            d="M3.59 6.09 12 11.7l8.41-5.61"
            pathLength={100}
            // The sheet stands in front of the flap's middle.
            strokeDasharray={filled ? "20 60 20 100" : undefined}
            className={cn(lid, "origin-[12px_6.09px] [scale:1_calc(1_-_var(--glowyx-icon-on)*2)]")}
          />
          {filled && (
            <path
              data-slot="mail-toggle-icon-sheet"
              d="M7 8.36V1.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v6.86M10.5 4.5h3"
              className={cn(
                comes,
                "[transition-delay:calc(var(--glowyx-icon-on)*80ms)] [translate:0_calc((1_-_var(--glowyx-icon-on))*5px)]",
              )}
            />
          )}
        </g>
      </Icon>
    );
  },
);

/** A parcel with two lids that fold out. */
export const BoxToggleIcon = forwardRef<SVGSVGElement, BoxToggleIconProps>(
  function BoxToggleIcon(props, ref) {
    return (
      <Icon ref={ref} {...props} slot="box-toggle-icon">
        <path d="M5.5 8.5h13v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2zM9 16.75h2.5" />
        <path data-slot="box-toggle-icon-tape" d="M12 8.5v4" className={goes} />
        <path
          data-slot="box-toggle-icon-lid"
          d="M5.5 8.5h4.25"
          className={cn(lid, "origin-[5.5px_8.5px] [rotate:calc(var(--glowyx-icon-on)*-135deg)]")}
        />
        <path
          data-slot="box-toggle-icon-lid"
          d="M18.5 8.5h-4.25"
          className={cn(lid, "origin-[18.5px_8.5px] [rotate:calc(var(--glowyx-icon-on)*135deg)]")}
        />
      </Icon>
    );
  },
);

/** Both pages of the book: a cover that turns over at the spine, and the one it lies on. */
const page = {
  d: "M12 4.5h7.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H12z",
  // So little that the lines stay as thick as they were.
  className:
    "origin-[12px_12px] transition-[transform] duration-250 ease-out [transform:skewY(calc(var(--glowyx-icon-on)*-10deg))]",
};

/** A book that opens at its spine. */
export const BookToggleIcon = forwardRef<SVGSVGElement, BookToggleIconProps>(
  function BookToggleIcon({ className, ...props }, ref) {
    return (
      <Icon
        ref={ref}
        {...props}
        className={cn("rtl:-scale-x-100", className)}
        slot="book-toggle-icon"
      >
        {/* Closed there is only one half of it, which stands in the middle. */}
        <g
          data-slot="book-toggle-icon-book"
          className="transition-[translate] duration-250 ease-out [translate:calc((var(--glowyx-icon-on)_-_1)*4.75px)_calc(var(--glowyx-icon-on)*0.8px)]"
        >
          <path data-slot="book-toggle-icon-page" d={page.d} className={page.className} />
          <path data-slot="book-toggle-icon-spine" d="M15.25 4.5v15" className={goes} />
          <g
            data-slot="book-toggle-icon-cover"
            className="origin-[12px_12px] opacity-(--glowyx-icon-on) ease-out [scale:calc(1_-_var(--glowyx-icon-on)*2)_1] [transition-delay:0s,calc((1_-_var(--glowyx-icon-on))*250ms)] [transition-duration:250ms,1ms] [transition-property:scale,opacity]"
          >
            <path data-slot="book-toggle-icon-page" d={page.d} className={page.className} />
          </g>
        </g>
      </Icon>
    );
  },
);

/** Two links of a chain, joined or apart. */
export const LinkToggleIcon = forwardRef<SVGSVGElement, LinkToggleIconProps>(
  function LinkToggleIcon(props, ref) {
    const half = "transition-[translate] duration-200 ease-out";
    // Each half has half of the bar between them, which draws back as they part. What is left of it
    // fades, or its round end would stay as a dot in each link.
    const bar =
      "opacity-(--glowyx-icon-on) [transition-property:stroke-dasharray,opacity] duration-200 ease-out [stroke-dasharray:calc(0.5px_+_var(--glowyx-icon-on)*3px)_20px]";
    return (
      <Icon ref={ref} {...props} slot="link-toggle-icon">
        <g transform="rotate(-45 12 12)">
          <g
            data-slot="link-toggle-icon-half"
            className={cn(half, "[translate:calc((var(--glowyx-icon-on)_-_1)*1.5px)]")}
          >
            <path d="M10 16.5H7a4.5 4.5 0 0 1 0-9h3" />
            <path data-slot="link-toggle-icon-bar" d="M8.5 12H12" className={bar} />
          </g>
          <g
            data-slot="link-toggle-icon-half"
            className={cn(half, "[translate:calc((1_-_var(--glowyx-icon-on))*1.5px)]")}
          >
            <path d="M14 7.5h3a4.5 4.5 0 0 1 0 9h-3" />
            <path data-slot="link-toggle-icon-bar" d="M15.5 12H12" className={bar} />
          </g>
        </g>
      </Icon>
    );
  },
);

/** A plug and its socket. */
export const PlugToggleIcon = forwardRef<SVGSVGElement, PlugToggleIconProps>(
  function PlugToggleIcon({ className, ...props }, ref) {
    const half = "transition-[translate] duration-200 ease-out";
    // The ends of the cables stay where they are: a cable is as much shorter as its half moves out.
    const cable =
      "transition-[stroke-dasharray] duration-200 ease-out [stroke-dasharray:calc(1px_+_var(--glowyx-icon-on)*2.5px)_20px]";
    return (
      <Icon
        ref={ref}
        {...props}
        className={cn("rtl:-scale-x-100", className)}
        slot="plug-toggle-icon"
      >
        <g
          data-slot="plug-toggle-icon-plug"
          className={cn(half, "[translate:calc((var(--glowyx-icon-on)_-_1)*2.5px)]")}
        >
          <path d="M12 7v10h-1.5a5 5 0 0 1 0-10z" />
          {/* Drawn in, their round ends lie under the plug's face. */}
          <path
            data-slot="plug-toggle-icon-prongs"
            d="M12 10h3M12 14h3"
            className="transition-[stroke-dasharray] duration-200 ease-out [stroke-dasharray:calc((1_-_var(--glowyx-icon-on))*3px)_20px]"
          />
          <path data-slot="plug-toggle-icon-cable" d="M5.5 12H2" className={cable} />
        </g>
        <g
          data-slot="plug-toggle-icon-socket"
          className={cn(half, "[translate:calc((1_-_var(--glowyx-icon-on))*2.5px)]")}
        >
          <path d="M12 7h1.5a5 5 0 0 1 0 10H12" />
          <path data-slot="plug-toggle-icon-cable" d="M18.5 12H22" className={cable} />
        </g>
      </Icon>
    );
  },
);

/** A telephone receiver, which lies down while a call is running, since a press ends it then. */
export const PhoneToggleIcon = forwardRef<SVGSVGElement, PhoneToggleIconProps>(
  function PhoneToggleIcon(props, ref) {
    return (
      <Icon ref={ref} {...props} slot="phone-toggle-icon">
        <g
          data-slot="phone-toggle-icon-receiver"
          className="origin-center transition-[rotate] duration-250 ease-out [rotate:calc(var(--glowyx-icon-on)*135deg)]"
        >
          <path
            transform="rotate(-135 12 12)"
            d="M2.5 13.4C2.5 10 6.7 7.6 12 7.6s9.5 2.4 9.5 5.8v1.4a1.6 1.6 0 0 1-2 1.55l-2.9-.75a1.6 1.6 0 0 1-1.2-1.4l-.15-1.55a10.5 10.5 0 0 0-6.5 0L8.6 14.2a1.6 1.6 0 0 1-1.2 1.4l-2.9.75a1.6 1.6 0 0 1-2-1.55z"
          />
        </g>
      </Icon>
    );
  },
);
