import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode, useId } from "react";
import { iconWeights, type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface SlashToggleIconOwnProps extends StateIconOwnProps {
  /**
   * For a button that says the opposite, such as "Mute": pressed means that the thing is off, so the
   * icon is struck through while the button is pressed. It changes nothing when `on` is set. Default
   * `false`.
   */
  invert?: boolean | undefined;
}

export interface EyeToggleIconOwnProps extends SlashToggleIconOwnProps {
  /** Closes the eye to a lid with lashes instead of striking it through. Default `false`. */
  lid?: boolean | undefined;
}

export interface MicToggleIconOwnProps extends SlashToggleIconOwnProps {
  /** How loud the voice is, from 0 to 1. The microphone fills with it while it is on. Left out, it stays empty. */
  level?: number | undefined;
}

type SvgProps = Omit<ComponentPropsWithoutRef<"svg">, "children">;

export type EyeToggleIconProps = EyeToggleIconOwnProps & SvgProps;
export type MicToggleIconProps = MicToggleIconOwnProps & SvgProps;
export type CameraToggleIconProps = SlashToggleIconOwnProps & SvgProps;
export type BellToggleIconProps = SlashToggleIconOwnProps & SvgProps;
export type SpeakerToggleIconProps = SlashToggleIconOwnProps & SvgProps;
export type ScreenShareToggleIconProps = SlashToggleIconOwnProps & SvgProps;
export type LocationToggleIconProps = SlashToggleIconOwnProps & SvgProps;
export type CaptionsToggleIconProps = SlashToggleIconOwnProps & SvgProps;

const slash = "M3 3l18 18";

/**
 * The line and the gap beside it draw themselves alike. The dash starts a little after the end of its
 * pattern, or its round end would show as a dot while there is no line.
 */
const drawn =
  "transition-[stroke-dashoffset] duration-180 ease-out [stroke-dasharray:100px_200px] [stroke-dashoffset:calc((1_-_var(--glowyx-slash-toggle-icons-off))*101px)]";

interface Drawing {
  slot: string;
  /** Draws no line, for an icon that shows by itself that it is off. */
  plain?: boolean | undefined;
  children: ReactNode;
}

const SlashIcon = forwardRef<SVGSVGElement, SlashToggleIconOwnProps & SvgProps & Drawing>(
  function SlashIcon(
    {
      slot,
      plain = false,
      on,
      size,
      weight = "regular",
      label,
      invert = false,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const mask = `${useId()}-mask`;
    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          slot,
          { on, size, weight, label },
          cn(
            invert && on === undefined
              ? "[--glowyx-slash-toggle-icons-off:var(--glowyx-icon-on)]"
              : "[--glowyx-slash-toggle-icons-off:calc(1_-_var(--glowyx-icon-on))]",
            className,
          ),
          props,
        )}
        {...props}
      >
        {plain ? (
          children
        ) : (
          <>
            {/* The gap is cut out and not painted, so what is behind the icon shows in it. */}
            <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
              <path d="M0 0h24v24H0z" fill="#fff" stroke="none" />
              <path
                data-slot={`${slot}-gap`}
                d={slash}
                pathLength={100}
                stroke="#000"
                strokeWidth={iconWeights[weight] + 3.5}
                className={drawn}
              />
            </mask>
            <g mask={`url(#${mask})`}>{children}</g>
            <path data-slot={`${slot}-slash`} d={slash} pathLength={100} className={drawn} />
          </>
        )}
      </svg>
    );
  },
);

/** The upper lid of the open eye. The lower one is the same line turned over. */
const upperLid = "M2 12C4.5 7.5 8 5.2 12 5.2S19.5 7.5 22 12";
const lowerLid = "M2 12c2.5 4.5 6 6.8 10 6.8S19.5 16.5 22 12";

/** An eye for what is shown or hidden, such as a password. */
export const EyeToggleIcon = forwardRef<SVGSVGElement, EyeToggleIconProps>(function EyeToggleIcon(
  { lid = false, ...props },
  ref,
) {
  return (
    <SlashIcon ref={ref} {...props} slot="eye-toggle-icon" plain={lid}>
      {lid ? (
        // Closed, only the lower half is left, so it moves up to the middle.
        <g
          data-slot="eye-toggle-icon-closing"
          className="transition-[translate] duration-180 ease-out [translate:0_calc(var(--glowyx-slash-toggle-icons-off)*-4px)]"
        >
          <path d={lowerLid} />
          <path
            data-slot="eye-toggle-icon-lid"
            d={upperLid}
            className="origin-center transition-[scale] duration-180 ease-out [scale:1_calc(1_-_var(--glowyx-slash-toggle-icons-off)*2)]"
          />
          <circle
            data-slot="eye-toggle-icon-pupil"
            cx="12"
            cy="12"
            r="3"
            className="origin-center opacity-[calc(1_-_var(--glowyx-slash-toggle-icons-off))] transition-[scale,opacity] duration-120 ease-out [scale:1_calc(1_-_var(--glowyx-slash-toggle-icons-off)*0.8)]"
          />
          {/* While they have no length, their round ends lie on the lower lid. */}
          <path
            data-slot="eye-toggle-icon-lashes"
            d="m5.45 16.35-1.8 2.15M12 18.8v2.8M18.55 16.35l1.8 2.15"
            className="transition-[stroke-dasharray] duration-120 ease-out [stroke-dasharray:calc(var(--glowyx-slash-toggle-icons-off)*2.8px)_24px] [transition-delay:calc(var(--glowyx-slash-toggle-icons-off)*90ms)]"
          />
        </g>
      ) : (
        <>
          <path d={`${upperLid}${lowerLid}`} />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </SlashIcon>
  );
});

/** A microphone, which can fill with the voice. */
export const MicToggleIcon = forwardRef<SVGSVGElement, MicToggleIconProps>(function MicToggleIcon(
  { level, ...props },
  ref,
) {
  // NaN, which a meter gives before it has heard anything, is no loudness either.
  const loud = level && level > 0 ? Math.min(level, 1) : 0;
  return (
    <SlashIcon ref={ref} {...props} slot="mic-toggle-icon">
      {/* There in a silence too, or the first sound would jump in and the last one vanish. */}
      {level !== undefined && (
        <rect
          data-slot="mic-toggle-icon-level"
          x="9"
          y="2.5"
          width="6"
          height="11.5"
          rx="3"
          fill="currentColor"
          stroke="none"
          className="opacity-[calc(1_-_var(--glowyx-slash-toggle-icons-off))] transition-[clip-path,opacity] duration-100 ease-linear"
          style={{ clipPath: `inset(${Math.round((1 - loud) * 1000) / 10}% 0 0)` }}
        />
      )}
      <rect x="9" y="2.5" width="6" height="11.5" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M9 21.5h6" />
    </SlashIcon>
  );
});

/** A video camera. */
export const CameraToggleIcon = forwardRef<SVGSVGElement, CameraToggleIconProps>(
  function CameraToggleIcon(props, ref) {
    return (
      <SlashIcon ref={ref} {...props} slot="camera-toggle-icon">
        <rect x="2" y="6" width="13" height="12" rx="2.5" />
        <path d="m15 10.6 5.3-3.1a.8.8 0 0 1 1.2.7v7.6a.8.8 0 0 1-1.2.7L15 13.4" />
      </SlashIcon>
    );
  },
);

/** A bell, which swings once when it comes on. */
export const BellToggleIcon = forwardRef<SVGSVGElement, BellToggleIconProps>(
  function BellToggleIcon(props, ref) {
    return (
      <SlashIcon ref={ref} {...props} slot="bell-toggle-icon">
        {/* Three turns one after the other that make none together, so the bell hangs straight before
            and after. On the way back they run at once, and nothing moves. */}
        <g
          data-slot="bell-toggle-icon-swing"
          className="origin-[12px_3px] transition-[rotate] ease-in-out [rotate:calc((1_-_var(--glowyx-slash-toggle-icons-off))*14deg)] [transition-duration:80ms]"
        >
          <g
            data-slot="bell-toggle-icon-swing"
            className="origin-[12px_3px] transition-[rotate] ease-in-out [rotate:calc((1_-_var(--glowyx-slash-toggle-icons-off))*-24deg)] [transition-delay:calc((1_-_var(--glowyx-slash-toggle-icons-off))*80ms)] [transition-duration:calc(80ms_+_(1_-_var(--glowyx-slash-toggle-icons-off))*60ms)]"
          >
            <g
              data-slot="bell-toggle-icon-swing"
              className="origin-[12px_3px] transition-[rotate] ease-in-out [rotate:calc((1_-_var(--glowyx-slash-toggle-icons-off))*10deg)] [transition-delay:calc((1_-_var(--glowyx-slash-toggle-icons-off))*220ms)] [transition-duration:calc(80ms_+_(1_-_var(--glowyx-slash-toggle-icons-off))*60ms)]"
            >
              <path d="M12 5V3M5 17h14c-1.2-1.4-1.6-3-1.6-6.4a5.4 5.4 0 0 0-10.8 0C6.6 14 6.2 15.6 5 17zM9.8 20.5a2.4 2.4 0 0 0 4.4 0" />
            </g>
          </g>
        </g>
      </SlashIcon>
    );
  },
);

/** A loudspeaker. */
export const SpeakerToggleIcon = forwardRef<SVGSVGElement, SpeakerToggleIconProps>(
  function SpeakerToggleIcon(props, ref) {
    return (
      <SlashIcon ref={ref} {...props} slot="speaker-toggle-icon">
        <path d="M3 9.5h3.5L11.5 5v14l-5-4.5H3zM15 9.2a4 4 0 0 1 0 5.6M18 6.2a8.2 8.2 0 0 1 0 11.6" />
      </SlashIcon>
    );
  },
);

/** A screen with an arrow that leaves it. */
export const ScreenShareToggleIcon = forwardRef<SVGSVGElement, ScreenShareToggleIconProps>(
  function ScreenShareToggleIcon(props, ref) {
    return (
      <SlashIcon ref={ref} {...props} slot="screen-share-toggle-icon">
        <rect x="2.5" y="3.5" width="19" height="13.5" rx="2" />
        <path d="M8 21h8M12 17v4M12 13.5v-6M9 10l3-3 3 3" />
      </SlashIcon>
    );
  },
);

/** The mark of a place on a map. */
export const LocationToggleIcon = forwardRef<SVGSVGElement, LocationToggleIconProps>(
  function LocationToggleIcon(props, ref) {
    return (
      <SlashIcon ref={ref} {...props} slot="location-toggle-icon">
        <path d="M12 21.5c-4.8-4.4-7.2-8-7.2-11.5a7.2 7.2 0 0 1 14.4 0c0 3.5-2.4 7.1-7.2 11.5z" />
        <circle cx="12" cy="10" r="2.6" />
      </SlashIcon>
    );
  },
);

/** Lines of text at the foot of a picture. */
export const CaptionsToggleIcon = forwardRef<SVGSVGElement, CaptionsToggleIconProps>(
  function CaptionsToggleIcon(props, ref) {
    return (
      <SlashIcon ref={ref} {...props} slot="captions-toggle-icon">
        <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
        <path d="M6.5 11.5h2M12 11.5h5.5M6.5 15.5H12M15.5 15.5h2" />
      </SlashIcon>
    );
  },
);
