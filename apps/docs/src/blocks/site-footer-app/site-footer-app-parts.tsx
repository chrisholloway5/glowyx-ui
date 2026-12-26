"use client";

import { cn } from "cn";
import {
  CopyButton,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  SegmentedControl,
  SegmentedControlItem,
  Status,
  type StatusProps,
  useHydrated,
  useInterval,
  useInView,
} from "glowyx-ui";
import { InfoIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { labels as ourLabels } from "./site-footer-app-data";

/** `planned`: work that was announced. What your function throws, or never answers, is unknown. */
export type ServiceState = "working" | "slow" | "broken" | "planned";

/** Asks how the service is. `signal` is aborted when the row goes, or when it takes too long. */
export type ServiceCheck = (options: { signal: AbortSignal }) => Promise<ServiceState>;

/** Only what the page changes: the words have functions among them, which a server can't hand over. */
type Labels = Partial<typeof ourLabels> | undefined;

const quiet =
  "min-h-6 pointer-coarse:min-h-11 rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2";

/** Each has an icon of its own shape, so it isn't told by a colour alone. */
const tones: Record<ServiceState | "asking" | "unknown", StatusProps["tone"]> = {
  asking: "default",
  working: "success",
  slow: "warning",
  broken: "error",
  planned: "info",
  unknown: "default",
};

/** So long an answer may take, in ms. */
const PATIENCE = 10_000;

export interface ServiceStatusProps {
  href: string;
  /** What your server knew as it sent the page. */
  state?: ServiceState | undefined;
  onCheck?: ServiceCheck | undefined;
  /** How long to wait before asking again, in seconds. */
  checkEvery: number;
  labels?: Labels;
}

/** How the service is, as a link to more. It asks once it is seen, and never in a hidden tab. */
export function ServiceStatus({
  href,
  state,
  onCheck,
  checkEvery,
  labels: ownLabels,
}: ServiceStatusProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const link = useRef<HTMLAnchorElement>(null);
  const isSeen = useInView(link, { once: true });
  const [found, setFound] = useState<ServiceState | "unknown" | null>(null);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  const check = async () => {
    if (!onCheck) return;
    const request = new AbortController();
    running.current = request;
    const { signal } = request;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tooLate = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("The service gave no answer.")), PATIENCE);
    });
    let next: ServiceState | "unknown";
    try {
      next = await Promise.race([onCheck({ signal }), tooLate]);
    } catch {
      // Never the last answer: a green tick that means nothing is worse than none.
      next = "unknown";
    }
    clearTimeout(timer);
    if (running.current !== request || signal.aborted) return;
    // Ends what is still on its way after too long a time.
    request.abort();
    setFound(Object.hasOwn(labels.states, next) ? next : "unknown");
  };
  useInterval(check, onCheck && isSeen ? checkEvery * 1000 : null, {
    immediate: true,
    whenHidden: "pause",
  });

  const now = found ?? state ?? "asking";
  return (
    <>
      <a ref={link} href={href} className={cn(quiet, "inline-flex min-w-0 items-center")}>
        <Status variant="icon" size="sm" tone={tones[now]} className="text-inherit">
          {labels.states[now]}
        </Status>
      </a>
      {/* Only a fault is worth a word to somebody in the middle of their work. */}
      <span role="status" className="sr-only">
        {found === "broken" ? labels.states.broken : ""}
      </span>
    </>
  );
}

export interface AboutVersionProps {
  version: string;
  region: string;
  labels?: Labels;
}

/** What support asks for: written out where there is room, and behind a button where there is none. */
export function AboutVersion({ version, region, labels: ownLabels }: AboutVersionProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const copy = (showLabel: boolean) => (
    <CopyButton
      value={() =>
        [
          version && `${labels.version}: ${version}`,
          region && `${labels.region}: ${region}`,
          `${labels.browser}: ${navigator.userAgent}`,
        ]
          .filter(Boolean)
          .join("\n")
      }
      label={labels.copy}
      copiedLabel={labels.copied}
      errorLabel={labels.notCopied}
      size={showLabel ? "sm" : "xs"}
      variant={showLabel ? "outline" : "ghost"}
      showLabel={showLabel}
      className={showLabel ? "self-start" : undefined}
    />
  );
  const facts = [
    { name: labels.version, value: version },
    { name: labels.region, value: region },
  ].filter(({ value }) => value);
  return (
    <>
      <div className="hidden min-w-0 items-center gap-2 font-mono text-muted-foreground @[60rem]/foot:flex">
        <dl className="m-0 flex min-w-0 flex-wrap gap-x-3">
          {facts.map(({ name, value }) => (
            <div key={name} className="min-w-0">
              <dt className="sr-only">{name}</dt>
              <dd className="wrap-anywhere m-0">
                <bdi>{value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
        {copy(false)}
      </div>
      <Popover>
        <PopoverTrigger
          className={cn(
            quiet,
            "wrap-anywhere inline-flex min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center gap-1.5 text-start @[60rem]/foot:hidden",
          )}
        >
          <InfoIcon aria-hidden="true" className="size-3.5 shrink-0" />
          {labels.about(version || region)}
        </PopoverTrigger>
        <PopoverContent className="flex w-64 max-w-full flex-col gap-3">
          <PopoverTitle>{labels.aboutTitle}</PopoverTitle>
          <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
            {facts.map(({ name, value }) => (
              <div key={name} className="contents">
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="wrap-anywhere m-0 font-mono">
                  <bdi>{value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
          {copy(true)}
        </PopoverContent>
      </Popover>
    </>
  );
}

export type ThemeChoice = "light" | "dark" | "system";

export interface ThemeChoicesProps {
  /** What was chosen, or `undefined` while your app doesn't know it yet: then none is marked. */
  value?: ThemeChoice | undefined;
  onValueChange?: ((value: ThemeChoice) => void) | undefined;
  labels?: Labels;
}

const choices = [
  { value: "light", Icon: SunIcon },
  { value: "dark", Icon: MoonIcon },
  { value: "system", Icon: MonitorIcon },
] as const;

/** Three signs of which one is on. Without `value` it keeps the choice itself and changes nothing. */
export function ThemeChoices({ value, onValueChange, labels: ownLabels }: ThemeChoicesProps) {
  const labels = { ...ourLabels, ...ownLabels };
  // What the browser remembers isn't known to a server, so none is marked until the script is there.
  const isHydrated = useHydrated();
  const [own, setOwn] = useState<ThemeChoice | null>(null);
  return (
    <SegmentedControl
      aria-label={labels.theme}
      size="sm"
      value={(isHydrated ? value : null) ?? own}
      onValueChange={(next) => {
        const choice = next as ThemeChoice;
        setOwn(choice);
        onValueChange?.(choice);
      }}
      className="shrink-0 noscript:hidden"
    >
      {choices.map(({ value, Icon }) => (
        <SegmentedControlItem key={value} value={value} aria-label={labels[value]}>
          <Icon className="size-3.5" />
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
