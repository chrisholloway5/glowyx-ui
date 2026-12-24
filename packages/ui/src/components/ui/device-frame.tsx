"use client";

import { cn } from "cn";
import { BatteryFullIcon, SignalIcon, WifiIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
  version,
} from "react";
import { useFitScale } from "../../hooks/use-fit-scale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";

type Device = "phone" | "tablet" | "laptop" | "monitor" | "watch";
type Size = "sm" | "md" | "lg" | "fill";

export interface DeviceFrameOwnProps {
  /** What is drawn. Default `"phone"`. */
  device?: Device | undefined;
  /** How a phone or a tablet is held. The others have one way to stand. Default `"portrait"`. */
  orientation?: "portrait" | "landscape" | undefined;
  /** Near black, a soft grey, or only its lines, for a wireframe. Default `"dark"`. */
  finish?: "dark" | "light" | "outline" | undefined;
  /**
   * How wide it is when there is room: a phone 160, 240 or 320px, a laptop 320, 480 or 640px. Held
   * the other way it is the same device. `"fill"` takes the width of what it stands in. In less room
   * it shrinks as a whole. Default `"md"`.
   */
  size?: Size | undefined;
  /** The dot of its camera. A watch has none. Default `"dot"`. */
  camera?: "dot" | "none" | undefined;
  /**
   * The row with the time and the battery above the content of a phone or a tablet, `true` with 10:24.
   * The time is a text of yours and no clock. Default `false`.
   */
  statusBar?: boolean | { time: string } | undefined;
  /** Lays the brand's light under it. Default `false`. */
  glow?: boolean | undefined;
  /**
   * What the picture shows, such as "The inbox on a phone". Without it the device is decoration, and
   * screen readers pass it by.
   */
  label?: string | undefined;
  /**
   * Whether people can press and reach what is on the screen. Without it the content is a picture of
   * an interface: it takes no pointer and no focus. Default `false`.
   */
  interactive?: boolean | undefined;
}

export type DeviceFrameProps = DeviceFrameOwnProps & PartProps<"div">;

/** A device in units of its own: a unit is a pixel of its screen, as people hold it. */
interface Shape {
  screen: readonly [width: number, height: number];
  /** Between the screen and the edge. */
  bezel: number;
  /** The corners of the body, and of the screen in it. */
  corners: readonly [body: number, screen: number];
  /** What stands out beside the body: a button, or the base of a laptop. */
  beside: number;
  camera: number;
  /** The row with the time, held upright and on its side. */
  bar: readonly [portrait: number, landscape: number];
  widths: Readonly<Record<Exclude<Size, "fill">, number>>;
}

const shapes: Readonly<Record<Device, Shape>> = {
  phone: {
    screen: [390, 844],
    bezel: 13,
    corners: [64, 51],
    beside: 3,
    camera: 26,
    bar: [54, 30],
    widths: { sm: 160, md: 240, lg: 320 },
  },
  tablet: {
    screen: [820, 1180],
    bezel: 38,
    corners: [66, 28],
    beside: 4,
    camera: 12,
    bar: [36, 36],
    widths: { sm: 240, md: 360, lg: 480 },
  },
  laptop: {
    screen: [1280, 800],
    bezel: 26,
    corners: [38, 12],
    beside: 94,
    camera: 9,
    bar: [0, 0],
    widths: { sm: 320, md: 480, lg: 640 },
  },
  monitor: {
    screen: [1440, 810],
    bezel: 24,
    corners: [34, 10],
    beside: 0,
    camera: 8,
    bar: [0, 0],
    widths: { sm: 320, md: 480, lg: 640 },
  },
  watch: {
    screen: [198, 242],
    bezel: 13,
    corners: [66, 53],
    beside: 6,
    camera: 0,
    bar: [0, 0],
    widths: { sm: 96, md: 144, lg: 192 },
  },
};

interface Frame {
  device: Device;
  isLandscape: boolean;
  finish: "dark" | "light" | "outline";
  /** The screen, in units, as it is held. */
  width: number;
  height: number;
  /** The width of all that is drawn, in units. */
  total: number;
  /** The width of the device in px when there is room. Not known for `"fill"`. */
  room: number | undefined;
  hasDot: boolean;
  time: string | undefined;
  label: string | undefined;
  interactive: boolean;
}

const FrameContext = createContext<Frame | null>(null);

/** So many units, wherever the element stands: the frame is the nearest container. */
const u = (units: number) => `calc(var(--glowyx-device-unit) * ${units})`;

/**
 * The colours of each finish. The dark one is as dark by day as at night, and the light one as light:
 * a device doesn't change with the page. The line inside its edge keeps both apart from any page.
 */
const finishes = {
  dark: {
    body: "bg-[color-mix(in_oklab,var(--primary)_6%,oklch(0.17_0_0))] [box-shadow:inset_0_0_0_1px_rgb(255_255_255/0.24),var(--glowyx-device-shadow)]",
    metal: "bg-[color-mix(in_oklab,var(--primary)_9%,oklch(0.36_0_0))]",
    dot: "bg-[oklch(0.3_0_0)]",
  },
  light: {
    body: "bg-[color-mix(in_oklab,var(--primary)_3%,oklch(0.9_0_0))] [box-shadow:inset_0_0_0_1px_rgb(0_0_0/0.14),var(--glowyx-device-shadow)]",
    metal: "bg-[color-mix(in_oklab,var(--primary)_3%,oklch(0.78_0_0))]",
    dot: "bg-[oklch(0.55_0_0)]",
  },
  outline: {
    body: "border-2 border-border bg-background [box-shadow:var(--glowyx-device-shadow)]",
    metal: "bg-border",
    dot: "bg-border",
  },
} as const;

/** What forced colours leave of a filled shape: its edge. */
const forcedEdge = "forced-colors:border forced-colors:border-[CanvasText]";

const shadows = {
  none: "[--glowyx-device-shadow:0_0_transparent]",
  soft: "[--glowyx-device-shadow:0_2cqw_6cqw_-2cqw_rgb(0_0_0/0.4)]",
  // A shadow adds nothing to what can be scrolled, where a blurred element beside the page's edge would.
  glow: "[--glowyx-device-shadow:0_2cqw_16cqw_-1cqw_color-mix(in_oklab,var(--glow-1,var(--primary))_55%,transparent)]",
};

/**
 * A phone, tablet, laptop, monitor or watch with a DeviceFrameScreen in it. Drawn without a picture
 * file, so it is sharp at any size. The shapes are of no maker.
 */
export const DeviceFrame = forwardRef<HTMLElement, DeviceFrameProps>(function DeviceFrame(
  {
    device = "phone",
    orientation = "portrait",
    finish = "dark",
    size = "md",
    camera = "dot",
    statusBar = false,
    glow = false,
    label,
    interactive = false,
    style,
    children,
    ...props
  },
  ref,
) {
  const shape = shapes[device];
  const canTurn = device === "phone" || device === "tablet";
  const isLandscape = canTurn && orientation === "landscape";
  const [across, along] = shape.screen;
  const [width, height] = isLandscape ? [along, across] : [across, along];
  // Held on its side, the button is on top.
  const beside = isLandscape ? 0 : shape.beside;
  const total = width + 2 * shape.bezel + 2 * beside;
  const upright = across + 2 * shape.bezel + 2 * shape.beside;
  const room = size === "fill" ? undefined : Math.round((shape.widths[size] * total) / upright);
  const time = !(canTurn && statusBar) ? undefined : statusBar === true ? "10:24" : statusBar.time;
  const hasDot = camera === "dot" && shape.camera > 0;

  const frame = useMemo<Frame>(
    () => ({
      device,
      isLandscape,
      finish,
      width,
      height,
      total,
      room,
      hasDot,
      time,
      label,
      interactive,
    }),
    [device, isLandscape, finish, width, height, total, room, hasDot, time, label, interactive],
  );

  const colors = finishes[finish];
  const lines = finish === "outline" ? "border-2 border-border bg-background" : colors.metal;
  const body = (
    <div
      data-slot="device-frame-body"
      className={cn("relative", colors.body, forcedEdge)}
      style={{
        borderRadius: u(shape.corners[0]),
        marginInline: u(beside),
        // The line of an outline is part of the edge, and not on top of it.
        padding: finish === "outline" ? `calc(${u(shape.bezel)} - 2px)` : u(shape.bezel),
      }}
    >
      {hasDot && device !== "phone" ? (
        <Camera
          size={shape.camera}
          inset={(shape.bezel - shape.camera) / 2}
          isLandscape={isLandscape}
          className={cn(colors.dot, forcedEdge)}
        />
      ) : null}
      {children}
    </div>
  );

  return usePart(
    "div",
    "device-frame",
    cn(
      "relative isolate max-w-full shrink-0",
      size === "fill" ? "w-full" : "w-(--glowyx-device-width)",
      glow ? shadows.glow : finish === "outline" ? shadows.none : shadows.soft,
    ),
    {
      ...props,
      style: {
        // What is inside is measured in parts of this width, so that all of it grows and shrinks together.
        containerType: "inline-size",
        "--glowyx-device-width": room === undefined ? undefined : `${room}px`,
        "--glowyx-device-unit": `calc(100cqw / ${total})`,
        ...style,
      } as CSSProperties,
      children: (
        <FrameContext.Provider value={frame}>
          {device === "watch" ? <Strap end="top" lines={lines} /> : null}
          <div
            data-slot="device-frame-device"
            className="relative"
            style={isLandscape ? { paddingTop: u(shape.beside) } : undefined}
          >
            {canTurn || device === "watch" ? (
              <Knob device={device} isLandscape={isLandscape} lines={lines} />
            ) : null}
            {body}
          </div>
          {device === "watch" ? <Strap end="bottom" lines={lines} /> : null}
          {device === "laptop" ? <Base finish={finish} lines={lines} /> : null}
          {device === "monitor" ? <Stand lines={lines} /> : null}
        </FrameContext.Provider>
      ),
    },
    ref,
    {
      "data-device": device,
      "data-orientation": isLandscape ? "landscape" : canTurn ? "portrait" : undefined,
      "data-finish": finish,
      "data-size": size,
    },
  );
});

/** A dot in the middle of the upper edge, which is on the left once the device lies on its side. */
function Camera({
  size,
  inset,
  isLandscape,
  className,
}: {
  size: number;
  inset: number;
  isLandscape: boolean;
  className: string;
}) {
  const middle = `calc(50% - ${u(size / 2)})`;
  const [left, top] = isLandscape ? [u(inset), middle] : [middle, u(inset)];
  return (
    <span
      aria-hidden="true"
      data-slot="device-frame-camera"
      className={cn("absolute rounded-full", className)}
      style={{ width: u(size), height: u(size), left, top }}
    />
  );
}

/** The hint of a button: on the right, or on top of a device that lies on its side. A watch has a crown. */
function Knob({
  device,
  isLandscape,
  lines,
}: {
  device: "phone" | "tablet" | "watch";
  isLandscape: boolean;
  lines: string;
}) {
  const { beside } = shapes[device];
  const [from, length] = { phone: [200, 92], tablet: [110, 84], watch: [74, 46] }[device] as [
    number,
    number,
  ];
  // It reaches a little under the body, so that no gap shows between them.
  const thick = u(beside * 2);
  return (
    <span
      aria-hidden="true"
      data-slot="device-frame-button"
      // Physical sides: right-0. A device doesn't turn round with the reading direction.
      className={cn("absolute", isLandscape ? "top-0" : "right-0", lines, forcedEdge)}
      style={{
        borderRadius: u(beside),
        ...(isLandscape
          ? { left: u(from), width: u(length), height: thick }
          : { top: u(from), height: u(length), width: thick }),
      }}
    />
  );
}

/** The end of a watch's strap, which fades out. */
function Strap({ end, lines }: { end: "top" | "bottom"; lines: string }) {
  return (
    <div
      aria-hidden="true"
      data-slot="device-frame-strap"
      className={cn(
        "relative -z-10 mx-auto",
        lines,
        forcedEdge,
        end === "top"
          ? "mask-t-from-10% mask-t-to-100% border-b-0"
          : "mask-b-from-10% mask-b-to-100% border-t-0",
      )}
      style={{
        width: u(150),
        height: u(52),
        // Under the round edge of the case.
        [end === "top" ? "marginBottom" : "marginTop"]: u(-12),
      }}
    />
  );
}

/** What a laptop stands on. */
function Base({ finish, lines }: { finish: DeviceFrameOwnProps["finish"]; lines: string }) {
  return (
    <div
      aria-hidden="true"
      data-slot="device-frame-base"
      className={cn("relative", lines, forcedEdge, "[box-shadow:var(--glowyx-device-shadow)]")}
      style={{ height: u(34), borderRadius: `${u(4)} ${u(4)} ${u(30)} ${u(30)}` }}
    >
      <span
        data-slot="device-frame-notch"
        className={cn(
          "absolute top-0",
          finish === "outline" ? "bg-border" : "bg-black/25",
          "forced-colors:bg-[CanvasText]",
        )}
        style={{
          left: `calc(50% - ${u(110)})`,
          width: u(220),
          height: u(12),
          borderRadius: `0 0 ${u(12)} ${u(12)}`,
        }}
      />
    </div>
  );
}

/** What a monitor stands on. */
function Stand({ lines }: { lines: string }) {
  return (
    <div aria-hidden="true" data-slot="device-frame-stand">
      <div
        data-slot="device-frame-neck"
        className={cn("mx-auto border-y-0", lines, "forced-colors:border-x")}
        style={{ width: u(230), height: u(120) }}
      />
      <div
        data-slot="device-frame-foot"
        className={cn("mx-auto", lines, forcedEdge, "[box-shadow:var(--glowyx-device-shadow)]")}
        style={{ width: u(480), height: u(20), borderRadius: `${u(12)} ${u(12)} ${u(4)} ${u(4)}` }}
      />
    </div>
  );
}

export interface DeviceFrameScreenOwnProps {
  /**
   * Lays the content out at this width in px, such as 390 for a phone or 1280 for a laptop, and makes
   * it smaller as a whole, so that a real page fits. Without it the content is as wide as the screen
   * is drawn.
   */
  screenWidth?: number | undefined;
  /**
   * Lets what is too tall be scrolled, instead of cutting it off. Give the device a `label` with it:
   * the screen then takes the focus, for the arrow keys. Default `false`.
   */
  scroll?: boolean | undefined;
}

export type DeviceFrameScreenProps = DeviceFrameScreenOwnProps & PartProps<"div">;

/** React 18 writes the attribute only for a text, React 19 only for a boolean. */
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

const alone: Frame = {
  device: "phone",
  isLandscape: false,
  finish: "outline",
  width: 390,
  height: 844,
  total: 390,
  room: undefined,
  hasDot: false,
  time: undefined,
  label: undefined,
  interactive: false,
};

/** The screen of a DeviceFrame, for a picture, a video or components of yours. */
export const DeviceFrameScreen = forwardRef<HTMLElement, DeviceFrameScreenProps>(
  function DeviceFrameScreen({ screenWidth, scroll = false, children, style, ...props }, ref) {
    const frame = useContext(FrameContext) ?? alone;
    const { device, isLandscape, width, height, total, room, hasDot, time, label } = frame;
    const shape = shapes[device];
    const bar = time === undefined ? 0 : shape.bar[isLandscape ? 1 : 0];

    const box = useRef<HTMLDivElement>(null);
    const wanted = screenWidth && screenWidth > 0 ? screenWidth : undefined;
    const drawn = room === undefined ? undefined : (room * width) / total;
    const scale = useFitScale(box, wanted ?? width, { initialWidth: drawn });

    const isPicture = !frame.interactive;
    const named = label ? { role: isPicture ? "img" : "group", "aria-label": label } : undefined;
    // In the box that scrolls, and not around it: a picture may take the focus, but hold nothing that does.
    const names = scroll ? undefined : named;

    let content: ReactNode = (
      <div
        data-slot="device-frame-content"
        {...(isPicture ? inert : undefined)}
        className={scroll ? "min-h-full" : "h-full"}
      >
        {children}
      </div>
    );
    if (scroll) {
      content = (
        <div
          data-slot="device-frame-scroller"
          {...named}
          // Without a name, a stop of Tab would say nothing.
          tabIndex={label ? 0 : undefined}
          className="size-full overflow-y-auto overscroll-contain focus-visible:outline-hidden focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring forced-colors:focus-visible:-outline-offset-2"
        >
          {content}
        </div>
      );
    }

    return usePart(
      "div",
      "device-frame-screen",
      cn(
        // A layer of its own, or Safari lets a moving video out of the round corners.
        "relative isolate flex w-full flex-col overflow-hidden bg-background text-foreground",
        "[box-shadow:0_0_0_1px_rgb(0_0_0/0.12)]",
        forcedEdge,
      ),
      {
        ...props,
        style: {
          aspectRatio: `${width} / ${height}`,
          borderRadius: u(shape.corners[1]),
          ...style,
        },
        children: (
          <>
            {bar > 0 ? <StatusBar height={bar} time={time} isLandscape={isLandscape} /> : null}
            <div
              ref={box}
              data-slot="device-frame-view"
              {...names}
              className="relative min-h-0 w-full flex-1"
            >
              <div
                data-slot="device-frame-page"
                className={cn(
                  // The containing block of what is `fixed` in it, so that a bar of the content stays
                  // on the screen; and a container, so that `@md:` asks for the width of the device.
                  "absolute top-0 overflow-hidden [contain:layout_paint] @container",
                  // Physical sides: left-0. The scale starts in this corner, whatever the content's direction.
                  "left-0 origin-top-left",
                )}
                style={
                  wanted
                    ? {
                        width: wanted,
                        height: (wanted * (height - bar)) / width,
                        transform: `scale(${scale})`,
                      }
                    : { width: "100%", height: "100%" }
                }
              >
                {content}
              </div>
            </div>
            {hasDot && device === "phone" ? (
              <Camera
                size={shape.camera}
                inset={14}
                isLandscape={isLandscape}
                className={cn(
                  "pointer-events-none bg-black [box-shadow:inset_0_0_0_1px_rgb(255_255_255/0.18)]",
                  forcedEdge,
                )}
              />
            ) : null}
          </>
        ),
      },
      ref,
    );
  },
);

/** The time on one side and three signs on the other, as every phone has them. */
function StatusBar({
  height,
  time,
  isLandscape,
}: {
  height: number;
  time: string | undefined;
  isLandscape: boolean;
}) {
  const sign = { width: u(18), height: u(18) };
  return (
    <div
      aria-hidden="true"
      data-slot="device-frame-status-bar"
      className="flex w-full shrink-0 select-none items-center justify-between font-semibold tabular-nums"
      style={{
        height: u(height),
        paddingInline: u(isLandscape ? 56 : 32),
        fontSize: u(16),
        lineHeight: 1,
      }}
    >
      <span data-slot="device-frame-time">{time}</span>
      <span data-slot="device-frame-signs" className="flex items-center" style={{ gap: u(5) }}>
        <SignalIcon data-slot="device-frame-sign" style={sign} />
        <WifiIcon data-slot="device-frame-sign" style={sign} />
        <BatteryFullIcon data-slot="device-frame-sign" style={{ width: u(24), height: u(24) }} />
      </span>
    </div>
  );
}
