"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { cn } from "cn";
import {
  CheckIcon,
  DownloadIcon,
  ImageOffIcon,
  ImageUpIcon,
  Maximize2Icon,
  RefreshCwIcon,
} from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useRender } from "../../hooks/use-render.js";
import { useRunning } from "../../hooks/use-running.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { cobalt, coral, sun } from "../../lib/glow.js";
import { isActive, type RunStatus, toRunStatus } from "../../lib/run-status.js";
import { linkTo, runsScript } from "../../lib/script-address.js";
import { Button } from "./button.js";
import { IconButton } from "./icon-button.js";
import { RadioGroup } from "./radio-group.js";

/** Where the picture is for people: on its way, there, broken off, or not to be had. */
type Phase = "busy" | "ready" | "stopped" | "failed";

export interface GeneratedImageLabels {
  /** While it waits its turn. Default `"Waiting to start"`. */
  pending: string;
  /** While it is made. Default `"Making a picture"`. */
  running: string;
  /** While it needs an answer from somebody. Default `"Waiting for you"`. */
  waiting: string;
  /** After somebody stopped it. Default `"Stopped"`. */
  stopped: string;
  /** Said aloud when it is there. Default `"The picture is ready"`. */
  ready: string;
  /** Shown when it failed without an `error`. Default `"The picture couldn’t be made."` */
  failed: string;
  /** Shown when the finished one can't be loaded. Default `"The picture couldn’t be loaded."` */
  broken: string;
  /** The button after a failure. Default `"Try again"`. */
  retry: string;
}

export interface GeneratedImageOwnProps {
  /** Where the work is. Default `"done"`. */
  status?: RunStatus | undefined;
  /** The address of the finished picture. It shows once `status` is `"done"` and it can be drawn. */
  src?: string | null | undefined;
  /** The address of a rough early picture. A newer one takes its place without a gap. */
  previewSrc?: string | null | undefined;
  /** What the picture shows, in words. Not the prompt: that is a wish. */
  alt: string;
  /** What was asked for. Screen readers offer it as the picture's description. */
  prompt?: string | undefined;
  /** Width divided by height of the picture that is to come. The tile has this shape from the start. Default `1`. */
  ratio?: number | undefined;
  /** How far it is, from 0 to 100, if you know. */
  progress?: number | null | undefined;
  /** Why there is none, for the state `"error"`: a failure, or a wish that isn't carried out. */
  error?: ReactNode | undefined;
  /** Shows a button that tries again after a failure or a stop. */
  onRetry?: (() => void) | undefined;
  /** What stands there until the picture comes: slow clouds of light, points that thicken, or a grey surface. Default `"veil"`. */
  variant?: "veil" | "grain" | "plain" | undefined;
  /** At most 160, 320 or 512px wide. In a group it fills its place. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Where the picture opens large. In a group with a choice GeneratedImageActions has a button for it. */
  href?: string | undefined;
  /** Another element around the picture, such as a router's link, or a button that opens a dialog. */
  render?: ReactElement<Record<string, unknown>> | undefined;
  /** What stands for this one in a group with a choice. */
  value?: string | undefined;
  /** The language of the percentage. Default the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words. */
  labels?: Partial<GeneratedImageLabels> | undefined;
  /** GeneratedImageActions. They show once the picture is there. */
  children?: ReactNode | undefined;
}

export type GeneratedImageProps = GeneratedImageOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof GeneratedImageOwnProps>;

const defaultLabels: GeneratedImageLabels = {
  pending: "Waiting to start",
  running: "Making a picture",
  waiting: "Waiting for you",
  stopped: "Stopped",
  ready: "The picture is ready",
  failed: "The picture couldn’t be made.",
  broken: "The picture couldn’t be loaded.",
  retry: "Try again",
};

/** What a picture tells the group around it. */
const GroupContext = createContext<{
  /** Whether one of them can be chosen. */
  choice: boolean;
  report: (id: string, phase: Phase | null) => void;
} | null>(null);

/** What the actions take from their picture. */
const PictureContext = createContext<{
  ready: boolean;
  src: string | undefined;
  alt: string;
  href: string | undefined;
  tile: { readonly current: HTMLElement | null };
}>({ ready: false, src: undefined, alt: "", href: undefined, tile: { current: null } });

/** How long the finished picture takes to sharpen, in milliseconds. */
const SHARPEN = 400;

const layer = (name: string) => `[data-slot=generated-image-${name}]`;
const dots =
  "radial-gradient(circle,rgb(0 0 0) var(--glowyx-generated-image-dot),transparent calc(var(--glowyx-generated-image-dot) + .6px))";

const styles = [
  `${layer("cloud")}{position:absolute;width:95%;height:95%;border-radius:50%;opacity:calc(.5 + .1 * var(--glow-dark,0));background:radial-gradient(closest-side,var(--glowyx-generated-image-cloud),transparent)}`,
  `${layer("cloud")}:nth-child(1){left:-25%;top:-20%}`,
  `${layer("cloud")}:nth-child(2){right:-28%;top:12%;animation-direction:alternate-reverse}`,
  `${layer("cloud")}:nth-child(3){left:8%;bottom:-38%}`,
  "@keyframes glowyx-generated-image-drift{from{transform:translate(0,0) scale(1)}50%{transform:translate(16%,10%) scale(1.15)}to{transform:translate(-8%,18%) scale(.95)}}",
  "@keyframes glowyx-generated-image-twinkle{from{opacity:.25}to{opacity:1}}",
  "@keyframes glowyx-generated-image-appear{from{opacity:0}}",
  "@keyframes glowyx-generated-image-sharpen{from{opacity:0;filter:blur(18px);transform:scale(1.04)}}",
  `${layer("grains")}{position:absolute;inset:0;background:linear-gradient(135deg,${cobalt},${coral});-webkit-mask-image:${dots};mask-image:${dots};-webkit-mask-size:10px 10px;mask-size:10px 10px}`,
  `${layer("grains")}:nth-child(2){-webkit-mask-position:5px 5px;mask-position:5px 5px}`,
  "@media (prefers-reduced-motion:no-preference){",
  `${layer("cloud")}{animation:glowyx-generated-image-drift 9s ease-in-out infinite alternate}`,
  `${layer("cloud")}:nth-child(2){animation-duration:12s}`,
  `${layer("grains")}{animation:glowyx-generated-image-twinkle 1.8s ease-in-out infinite alternate}`,
  `${layer("grains")}:nth-child(2){animation-delay:-1.8s}`,
  `${layer("picture")}[data-enter=rough]{animation:glowyx-generated-image-appear .2s ease-out}`,
  `${layer("picture")}[data-enter=final]{animation:glowyx-generated-image-sharpen ${SHARPEN}ms ease-out}`,
  "}",
  `[data-paused] ${layer("cloud")},[data-paused] ${layer("grains")}{animation-play-state:paused}`,
].join("");

/** Asks the browser for a picture and says when it can be drawn without a gap. */
async function decoded(src: string): Promise<void> {
  const image = new window.Image();
  image.src = src;
  if (typeof image.decode === "function") return image.decode();
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });
}

interface Shown {
  src: string;
  /** What it took the place of. It stays below until this one has come in. */
  before?: string | undefined;
  /** Whether it is coming in. */
  enters: boolean;
}

/** The picture to draw for an address: the last one that can be. */
function useShown(target: string | undefined) {
  // What is there at the start is drawn at once: on a server, and in a chat that is opened again.
  const [shown, setShown] = useState<Shown | null>(target ? { src: target, enters: false } : null);
  const [broken, setBroken] = useState<string | null>(null);
  const now = useRef(shown);
  /** One that can't be drawn isn't kept below the next either. */
  const fail = useCallback((address: string | null) => {
    setBroken(address);
    setShown((last) => (last?.src === address ? null : last));
  }, []);
  useEffect(() => {
    now.current = shown;
  }, [shown]);

  const [wanted, setWanted] = useState(target);
  if (wanted !== target) {
    setWanted(target);
    // What couldn't be loaded may be there now: a second try can have the same address.
    setBroken(null);
    if (!target) setShown(null);
  }

  useEffect(() => {
    if (!target) return;
    if (now.current?.src === target) return;
    let over = false;
    decoded(target).then(
      () => {
        if (!over) setShown((last) => ({ src: target, before: last?.src, enters: true }));
      },
      () => {
        if (!over) fail(target);
      },
    );
    return () => {
      over = true;
    };
  }, [target, fail]);

  useEffect(() => {
    if (!shown?.enters) return;
    const timer = setTimeout(() => setShown({ src: shown.src, enters: false }), SHARPEN + 50);
    return () => clearTimeout(timer);
  }, [shown]);

  return { shown, broken: target !== undefined && broken === target, fail };
}

const widths = {
  sm: "max-w-(--glowyx-generated-image-width,--spacing(40))",
  md: "max-w-(--glowyx-generated-image-width,--spacing(80))",
  lg: "max-w-(--glowyx-generated-image-width,--theme(--container-lg))",
};
const surround =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background";

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/**
 * The place of a picture that is being made, in its final shape from the first moment: what it is
 * waiting for, rough versions, the finished one, or why there is none. `className` and every other prop
 * go to the tile.
 */
export const GeneratedImage = forwardRef<HTMLDivElement, GeneratedImageProps>(
  function GeneratedImage(
    {
      status: statusProp = "done",
      src,
      previewSrc,
      alt,
      prompt,
      ratio = 1,
      progress,
      error,
      onRetry,
      variant = "veil",
      size = "md",
      href,
      render,
      value,
      locale,
      labels: ownLabels,
      children,
      className,
      style,
      onKeyDown,
      ...props
    },
    forwardedRef,
  ) {
    const labels = { ...defaultLabels, ...ownLabels };
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const group = useContext(GroupContext);
    const status = toRunStatus(statusProp);
    const done = status === "done";
    const { shown, broken, fail } = useShown((done ? src : previewSrc) || undefined);

    const phase: Phase =
      status === "error" || (done && (broken || !src))
        ? "failed"
        : status === "stopped"
          ? "stopped"
          : isActive(status) || shown?.src !== src
            ? "busy"
            : "ready";
    const busy = phase === "busy";
    const ready = phase === "ready";
    const running = useRunning(root, !busy || status === "pending");
    const word = done ? labels.running : labels[status === "error" ? "failed" : status];
    const known = busy && !done && progress !== null && progress !== undefined;
    const percent = Math.min(100, Math.max(0, progress || 0));
    const format = useFormatLocale(locale);

    // The group speaks for all of its pictures.
    const { announce, region } = useAnnounce();
    const report = group?.report;
    useEffect(() => {
      if (!report) return;
      report(id, phase);
      return () => report(id, null);
    }, [report, id, phase]);
    const told = useRef<Phase>(phase === "busy" ? "stopped" : phase);
    const say = useStableCallback((next: Phase) => {
      const reason = typeof error === "string" ? error : broken ? labels.broken : labels.failed;
      announce(
        next === "ready" ? labels.ready : next === "failed" ? reason : next === "busy" ? word : "",
      );
    });
    useEffect(() => {
      if (report || told.current === phase) return;
      told.current = phase;
      say(phase);
    }, [report, phase, say]);

    // One that failed before React took over has said so already.
    useEffect(() => {
      const image = root.current?.querySelector("img");
      if (!image?.complete || image.naturalWidth > 0) return;
      const { src: address } = image;
      const own = image.getAttribute("src");
      decoded(address).catch(() => fail(own));
    }, [fail]);

    const chooses = group?.choice === true;
    const opens =
      !chooses &&
      phase !== "failed" &&
      shown !== null &&
      (href !== undefined || render !== undefined);
    const enter = shown?.enters ? (ready ? "final" : "rough") : undefined;
    const pictureClasses = "absolute inset-0 size-full object-contain";
    const pictures = phase !== "failed" && shown && (
      <span
        data-slot="generated-image-pictures"
        className="absolute inset-0 block overflow-hidden rounded-[inherit]"
      >
        {shown.before && (
          <img
            key={shown.before}
            src={shown.before}
            alt=""
            data-slot="generated-image-picture"
            className={pictureClasses}
          />
        )}
        <img
          key={shown.src}
          src={shown.src}
          alt={alt}
          aria-describedby={prompt ? `${id}-prompt` : undefined}
          data-slot="generated-image-picture"
          data-enter={enter}
          className={pictureClasses}
          onError={() => fail(shown.src)}
        />
      </span>
    );
    const opener = useRender({
      defaultTagName: "a",
      render,
      enabled: opens,
      props: mergeProps<"a">(
        {
          href,
          className: cn(
            "absolute inset-0 block rounded-[inherit] border-0 bg-transparent p-0",
            render ? "cursor-(--glowyx-cursor-action,pointer)" : "cursor-zoom-in",
            surround,
          ),
        },
        { children: pictures },
        { "data-slot": "generated-image-open" } as object,
      ),
    });

    const context = useMemo(
      () => ({ ready, src: src || undefined, alt, href: chooses ? href : undefined, tile: root }),
      [ready, src, alt, chooses, href],
    );
    /** The button goes with its press, and the focus stays with the picture. */
    const retry = onRetry && (
      <Button
        size="sm"
        variant="outline"
        data-slot="generated-image-retry"
        onClick={() => {
          root.current?.focus({ preventScroll: true });
          onRetry();
        }}
      >
        <RefreshCwIcon aria-hidden="true" />
        {labels.retry}
      </Button>
    );

    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: it only keeps the arrow keys of its buttons from the group
      <div
        ref={ref}
        tabIndex={-1}
        data-slot="generated-image"
        data-status={status}
        data-variant={variant}
        data-size={size}
        data-paused={busy && !running ? "" : undefined}
        className={cn(
          "relative isolate grid aspect-(--glowyx-generated-image-ratio) w-full min-w-0 rounded-(--glowyx-generated-image-radius,--theme(--radius-xl)) bg-muted text-foreground forced-colors:border",
          surround,
          group ? "" : widths[size],
          className,
        )}
        style={
          { "--glowyx-generated-image-ratio": ratio > 0 ? ratio : 1, ...style } as CSSProperties
        }
        {...props}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          // The arrows choose from a radio button, not from a button that lies over a picture.
          if (
            chooses &&
            event.key.startsWith("Arrow") &&
            !(event.target as Element).closest("[role=radio]")
          )
            event.stopPropagation();
        }}
      >
        {opens ? opener : pictures}
        {(busy || enter === "final") && (
          <span
            aria-hidden="true"
            data-slot="generated-image-waiting"
            data-leaving={busy ? undefined : ""}
            className={cn(
              "pointer-events-none absolute inset-0 block overflow-hidden rounded-[inherit] transition-opacity duration-400 motion-reduce:transition-none forced-colors:hidden",
              status === "pending" && "opacity-60",
              // A rough picture is seen through it, better and better.
              shown && "opacity-[calc(0.7_-_0.5*var(--glowyx-generated-image-progress))]",
              !busy && "opacity-0",
              variant === "plain" &&
                !shown &&
                "animate-pulse bg-[color-mix(in_oklab,--theme(--color-foreground)_8%,--theme(--color-muted))] motion-reduce:animate-none",
            )}
            style={
              {
                "--glowyx-generated-image-progress": percent / 100,
                "--glowyx-generated-image-dot": `${0.8 + (percent / 100) * 2.4}px`,
              } as CSSProperties
            }
          >
            {variant === "veil" &&
              [cobalt, coral, sun].map((color) => (
                <span
                  key={color}
                  data-slot="generated-image-cloud"
                  style={{ "--glowyx-generated-image-cloud": color } as CSSProperties}
                />
              ))}
            {variant === "grain" && (
              <>
                <span data-slot="generated-image-grains" />
                <span data-slot="generated-image-grains" />
              </>
            )}
          </span>
        )}
        {phase === "failed" && (
          <div
            data-slot="generated-image-failure"
            className="flex min-w-0 flex-col items-center justify-center gap-2.5 p-4 text-center text-sm"
          >
            <ImageOffIcon
              aria-hidden="true"
              data-slot="generated-image-failure-icon"
              className="size-5 shrink-0 text-muted-foreground"
            />
            <div data-slot="generated-image-reason" className="max-w-full wrap-anywhere">
              {error ?? (broken || (done && !src) ? labels.broken : labels.failed)}
            </div>
            {retry}
          </div>
        )}
        {(busy || phase === "stopped") && (
          <div
            data-slot="generated-image-status"
            // Not on the tile: a screen reader keeps quiet about the live region in a busy element.
            aria-busy={busy || undefined}
            className="z-1 m-2 flex min-w-0 flex-wrap items-center gap-2 self-end"
          >
            <span
              data-slot="generated-image-word"
              className="max-w-full rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-background/85 px-2.5 py-1 font-medium text-xs tabular-nums wrap-break-word forced-colors:border"
            >
              {word}
              {known && (
                <span
                  data-slot="generated-image-percent"
                  className="ms-1.5 text-muted-foreground"
                  suppressHydrationWarning
                >
                  {new Intl.NumberFormat(format, { style: "percent" }).format(
                    Math.round(percent) / 100,
                  )}
                </span>
              )}
            </span>
            {phase === "stopped" && retry}
          </div>
        )}
        {known && (
          <span
            data-slot="generated-image-track"
            className="absolute inset-0 overflow-hidden rounded-[inherit] pointer-events-none"
          >
            <span
              role="progressbar"
              aria-label={word}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(percent)}
              data-slot="generated-image-progress"
              className="absolute inset-x-0 bottom-0 block h-1 bg-background/60"
            >
              <span
                data-slot="generated-image-bar"
                className="block h-full bg-primary transition-[width] duration-150 motion-reduce:transition-none forced-colors:bg-[Highlight]"
                style={{ width: `${percent}%` }}
              />
            </span>
          </span>
        )}
        {chooses && ready && (
          // Without this, a Field around the group would name every radio button after itself.
          <BaseField.Root render={contentsOnly}>
            <BaseRadio.Root
              value={value ?? id}
              aria-label={alt}
              data-slot="generated-image-choice"
              className={cn(
                "absolute inset-0 cursor-(--glowyx-cursor-action,pointer) rounded-[inherit] data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-readonly:cursor-default",
                "transition-shadow duration-150 motion-reduce:transition-none",
                "data-checked:ring-2 data-checked:ring-primary data-checked:ring-offset-[length:var(--glowyx-ring-offset,2px)] data-checked:ring-offset-background",
                surround,
                // Thicker, or nobody would see that the chosen one has the focus too.
                "data-checked:focus-visible:ring-[5px] data-checked:focus-visible:ring-ring",
                "forced-colors:data-checked:outline-2 forced-colors:data-checked:outline-[Highlight] forced-colors:data-checked:outline-solid",
              )}
            >
              <BaseRadio.Indicator
                keepMounted
                data-slot="generated-image-mark"
                className={cn(
                  choiceClasses.mark.round,
                  "absolute start-2 top-2 size-6 shadow-sm [&_svg]:size-3.5 not-data-checked:[&_svg]:invisible",
                )}
              >
                <CheckIcon aria-hidden="true" />
              </BaseRadio.Indicator>
            </BaseRadio.Root>
          </BaseField.Root>
        )}
        <PictureContext.Provider value={context}>{children}</PictureContext.Provider>
        {prompt && (
          <span hidden id={`${id}-prompt`} data-slot="generated-image-prompt">
            {prompt}
          </span>
        )}
        {!group && region}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-generated-image", precedence: "default" }}>{styles}</style>
      </div>
    );
  },
);

export interface GeneratedImageGroupOwnProps {
  /** How many versions were asked for. Those that aren't there yet keep a place. Default as many as there are. */
  count?: number | undefined;
  /** Two beside each other, or as many as fit. Default `"grid"`. */
  layout?: "grid" | "row" | undefined;
  /** The chosen one, by its `value`. `null` for none. With this, `defaultValue` or `onValueChange` one can be chosen. */
  value?: string | null | undefined;
  /** The one chosen at the start. */
  defaultValue?: string | null | undefined;
  /** Runs when somebody chooses. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Names the group. Default `"Pictures"`. */
  label?: string | undefined;
  /** Said aloud when the work begins. Default `"Making 4 pictures"`. */
  makingLabel?: ((count: number) => string) | undefined;
  /** Said aloud once, when none is on its way any more. Default `"3 of 4 pictures are ready"`. */
  readyLabel?: ((ready: number, count: number) => string) | undefined;
}

export type GeneratedImageGroupProps = GeneratedImageGroupOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof GeneratedImageGroupOwnProps>;

const pictures = (count: number) => (count === 1 ? "1 picture" : `${count} pictures`);

/** Several versions of one picture, of which one can be chosen. Each comes by itself, and one that fails leaves the others. */
export const GeneratedImageGroup = forwardRef<HTMLDivElement, GeneratedImageGroupProps>(
  function GeneratedImageGroup(
    {
      count = 0,
      layout = "grid",
      value,
      defaultValue,
      onValueChange,
      label = "Pictures",
      makingLabel = (all) => `Making ${pictures(all)}`,
      readyLabel = (ready, all) => `${ready} of ${pictures(all)} ${all === 1 ? "is" : "are"} ready`,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const choice = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
    const { announce, region } = useAnnounce();
    const [phases] = useState(() => new Map<string, Phase>());
    const busy = useRef(false);
    const queued = useRef(false);

    const look = useStableCallback(() => {
      const all = [...phases.values()];
      const now = all.includes("busy");
      if (now === busy.current || all.length === 0) return;
      busy.current = now;
      announce(
        now
          ? makingLabel(all.length)
          : readyLabel(all.filter((one) => one === "ready").length, all.length),
      );
    });
    const report = useCallback(
      (id: string, phase: Phase | null) => {
        if (phase) phases.set(id, phase);
        else phases.delete(id);
        if (queued.current) return;
        queued.current = true;
        // When all of them have told theirs.
        queueMicrotask(() => {
          queued.current = false;
          look();
        });
      },
      [phases, look],
    );
    const context = useMemo(() => ({ choice, report }), [choice, report]);

    const missing = Math.max(0, Math.floor(count || 0) - Children.toArray(children).length);
    const content = (
      <GroupContext.Provider value={context}>
        {children}
        {Array.from({ length: missing }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: empty places are all the same
          <GeneratedImage key={`place-${i}`} status="pending" alt="" />
        ))}
        {region}
      </GroupContext.Provider>
    );
    const shared = {
      "aria-label": props["aria-labelledby"] ? undefined : label,
      "data-slot": "generated-image-group",
      "data-layout": layout,
      className: cn(
        "relative grid w-full gap-3",
        layout === "grid"
          ? "max-w-lg grid-cols-2"
          : "grid-cols-[repeat(auto-fit,minmax(min(8rem,100%),1fr))]",
        className,
      ),
      ...props,
    };
    if (!choice)
      return (
        // biome-ignore lint/a11y/useSemanticElements: it groups pictures, not the fields of a form
        <div ref={ref} role="group" {...shared}>
          {content}
        </div>
      );
    return (
      <RadioGroup<string | null>
        ref={ref}
        {...shared}
        value={value}
        defaultValue={defaultValue ?? null}
        onValueChange={(next) => {
          if (next !== null) onValueChange?.(next);
        }}
      >
        {content}
      </RadioGroup>
    );
  },
);

export interface GeneratedImageActionsLabels {
  /** Default `"Download"`. */
  download: string;
  /** Default `"Make another"`. */
  regenerate: string;
  /** Default `"Use as a start"`. */
  use: string;
  /** Default `"Open"`. */
  open: string;
}

export interface GeneratedImageActionsOwnProps {
  /** Whether there is a button that saves the picture. Default `true`. */
  showDownload?: boolean | undefined;
  /** The name of the saved file. Its ending comes from the picture. Default `"picture"`. */
  fileName?: string | undefined;
  /** Shows a button that makes the picture once more. */
  onRegenerate?: (() => void) | undefined;
  /** Shows a button that takes this picture as the start of the next. */
  onUse?: (() => void) | undefined;
  /** The names of the buttons. */
  labels?: Partial<GeneratedImageActionsLabels> | undefined;
  /** More buttons, such as IconButtons of the size `sm`. */
  children?: ReactNode | undefined;
}

export type GeneratedImageActionsProps = GeneratedImageActionsOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof GeneratedImageActionsOwnProps>;

const endings: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

/** Saves a picture. By way of a blob: browsers don't save long data addresses, nor files of other sites. */
async function save(src: string, name: string) {
  if (runsScript(src)) return;
  const link = document.createElement("a");
  link.download = name;
  let made: string | undefined;
  try {
    const answer = await fetch(src);
    if (!answer.ok) throw new Error(answer.statusText);
    const blob = await answer.blob();
    const ending = endings[blob.type];
    if (ending && !name.toLowerCase().endsWith(`.${ending}`)) link.download = `${name}.${ending}`;
    made = URL.createObjectURL(blob);
    link.href = made;
  } catch {
    // Another site that doesn't hand it over: then it opens beside the page, to be saved there.
    link.href = src;
    link.target = "_blank";
    link.rel = "noopener";
  }
  link.click();
  // Not at once: Safari reads the file only later, and would save an empty one.
  if (made) setTimeout((url: string) => URL.revokeObjectURL(url), 60_000, made);
}

/** The buttons over the corner of a finished picture. Put it inside GeneratedImage. */
export const GeneratedImageActions = forwardRef<HTMLDivElement, GeneratedImageActionsProps>(
  function GeneratedImageActions(
    {
      showDownload = true,
      fileName = "picture",
      onRegenerate,
      onUse,
      labels: ownLabels,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { ready, src, alt, href, tile } = useContext(PictureContext);
    const [saving, setSaving] = useState(false);
    const again = useRef(false);
    // While another one is made the buttons are gone, and the focus would go with them.
    useEffect(() => {
      if (ready || !again.current) return;
      again.current = false;
      const active = tile.current?.ownerDocument.activeElement;
      if (!active || active === active.ownerDocument.body)
        tile.current?.focus({ preventScroll: true });
    }, [ready, tile]);
    const labels = {
      download: "Download",
      regenerate: "Make another",
      use: "Use as a start",
      open: "Open",
      ...ownLabels,
    };
    if (!ready || !src) return null;
    return (
      // biome-ignore lint/a11y/useSemanticElements: it groups buttons, not the fields of a form
      <div
        ref={ref}
        role="group"
        // Four pictures have four buttons called Download.
        aria-label={alt}
        data-slot="generated-image-actions"
        className={cn(
          // `dark` turns the tokens inside: on a picture of any colour the buttons are light on dark.
          "dark absolute end-2 top-2 z-2 flex max-w-[calc(100%-1rem)] flex-wrap justify-end rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-background/75 text-foreground backdrop-blur-sm forced-colors:border forced-colors:bg-[Canvas]",
          className,
        )}
        {...props}
      >
        {href !== undefined && (
          <IconButton size="sm" label={labels.open} render={<a {...linkTo(href)} />}>
            <Maximize2Icon aria-hidden="true" />
          </IconButton>
        )}
        {showDownload && (
          <IconButton
            size="sm"
            label={labels.download}
            loading={saving}
            onClick={async () => {
              setSaving(true);
              await save(src, fileName);
              setSaving(false);
            }}
          >
            <DownloadIcon aria-hidden="true" />
          </IconButton>
        )}
        {onRegenerate && (
          <IconButton
            size="sm"
            label={labels.regenerate}
            onClick={() => {
              again.current = true;
              onRegenerate();
            }}
          >
            <RefreshCwIcon aria-hidden="true" />
          </IconButton>
        )}
        {onUse && (
          <IconButton size="sm" label={labels.use} onClick={() => onUse()}>
            <ImageUpIcon aria-hidden="true" />
          </IconButton>
        )}
        {children}
      </div>
    );
  },
);
