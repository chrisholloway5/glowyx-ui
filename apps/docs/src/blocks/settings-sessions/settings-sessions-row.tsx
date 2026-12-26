"use client";

import {
  Badge,
  Button,
  type FormResult,
  formatRelativeTime,
  InlineMessage,
  RelativeTime,
  useFormSubmit,
} from "glowyx-ui";
import {
  CircleHelpIcon,
  LaptopIcon,
  SmartphoneIcon,
  SquareTerminalIcon,
  TabletIcon,
} from "lucide-react";
import type { labels as ourLabels, Session } from "./settings-sessions-data";

const icons = {
  computer: LaptopIcon,
  phone: SmartphoneIcon,
  tablet: TabletIcon,
  program: SquareTerminalIcon,
  unknown: CircleHelpIcon,
};

/** What people call it, for the names of buttons and for what is said. */
export const nameOf = ({ device, app }: Session) => `${device}, ${app}`;

const DAY = 86_400_000;

interface SessionRowProps {
  session: Session;
  /** Signs it out. */
  end: (options: { signal: AbortSignal }) => Promise<FormResult<never>>;
  /** Called once that has worked. */
  onEnded: () => void;
  hasDetails: boolean;
  /** From how many days on the row says that nobody uses it. */
  unusedAfter: number;
  /** The time it is, for a page that stands still. */
  now: string | undefined;
  /** The time it was when the page was made. */
  today: number;
  labels: typeof ourLabels;
  locale: string;
  timeZone: string | undefined;
}

/** One device. It goes only once the server has signed it out. */
export function SessionRow({
  session,
  end,
  onEnded,
  hasDetails,
  unusedAfter,
  now,
  today,
  labels,
  locale,
  timeZone,
}: SessionRowProps) {
  const { device, app, kind, place, address, lastActiveAt, isCurrent } = session;
  const { submit, pending, message } = useFormSubmit<null, never>((_, options) => end(options), {
    offlineMessage: labels.offline,
    onDone: onEnded,
  });
  const Icon = icons[kind];
  const isUnused = today - Date.parse(lastActiveAt) > unusedAfter * DAY;
  // The words around it may stand in another order in another language.
  const [before = "", after = ""] = labels.lastActive("\0").split("\0");
  const exact = new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeStyle: "short",
    timeZone,
  }).format(new Date(lastActiveAt));

  return (
    <li
      data-session={session.id}
      className="flex min-w-0 items-start gap-4 py-4 first:pt-0 last:pb-0 @md/rows:items-center"
    >
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
      >
        <Icon className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex min-w-0 flex-col items-start gap-3 @md/rows:flex-row @md/rows:items-center">
          <div className="flex min-w-0 max-w-full flex-col gap-0.5 text-sm @md/rows:flex-1">
            <p className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 font-medium">
              <span className="min-w-0 max-w-full">
                {device}, {app}
              </span>
              {isCurrent && (
                <Badge
                  variant="secondary"
                  className="wrap-anywhere h-auto max-w-full whitespace-normal"
                >
                  {labels.current}
                </Badge>
              )}
              {isUnused && !isCurrent && (
                <Badge
                  variant="outline"
                  className="wrap-anywhere h-auto max-w-full whitespace-normal"
                >
                  {labels.unused(unusedAfter)}
                </Badge>
              )}
            </p>
            <p className="text-muted-foreground">{place ? labels.near(place) : labels.noPlace}</p>
            <p className="text-muted-foreground">
              {isCurrent ? (
                labels.active
              ) : (
                <>
                  {before}
                  {now ? (
                    <time dateTime={lastActiveAt}>
                      {formatRelativeTime(lastActiveAt, { now, locale, timeZone })}
                    </time>
                  ) : (
                    <RelativeTime
                      value={lastActiveAt}
                      format="always"
                      locale={locale}
                      timeZone={timeZone}
                    />
                  )}
                  {after}
                </>
              )}
            </p>
            {hasDetails && (
              <p className="text-muted-foreground tabular-nums">
                <bdi>{address ?? labels.noAddress}</bdi>
                <br />
                <time dateTime={lastActiveAt}>{exact}</time>
              </p>
            )}
          </div>
          {!isCurrent && (
            <Button
              variant="outline"
              size="sm"
              loading={pending}
              aria-label={labels.signOutOf(nameOf(session))}
              onClick={() => submit(null)}
              className="wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal"
            >
              {labels.signOut}
            </Button>
          )}
        </div>
        <InlineMessage
          size="md"
          tone="error"
          toneLabel={labels.error}
          live="assertive"
          className="empty:hidden"
        >
          {message}
        </InlineMessage>
      </div>
    </li>
  );
}
