"use client";

import { buttonVariants, Callout } from "glowyx-ui";
import { PaymentFailedBar } from "@/components/payment-failed/payment-failed-bar";
import { inside } from "@/content/site";
import type { Key, Me } from "@/lib/acts";
import { useFormats } from "@/lib/formats";
import { Panels } from "./panels";
import { useAnswer, useSession } from "./session";

const DAY = 86_400_000;

/** "since 14:20", or with the day if it was an earlier one. */
function sinceWhen(moment: string, locale: string, timeZone: string): string {
  const at = new Date(moment);
  const isToday = Date.now() - at.getTime() < DAY / 2;
  const form = new Intl.DateTimeFormat(locale, {
    timeZone,
    ...(isToday ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "long" }),
  });
  return `since ${form.format(at)}`;
}

/** A guest gets less from the server, and reads so. */
const leadFor = ({ role, place }: Me) =>
  role === "guest"
    ? `The keys of ${place} that somebody has given you.`
    : `What hangs in ${place}, and who has the rest.`;

/**
 * The first page behind the door. Your own product begins here: put it in place of the board. It shows how a page asks
 * for what it needs, and that a guest gets less from the server than an owner.
 */
export function KeyBoard() {
  const { me } = useSession();
  const answer = useAnswer("keys");
  const { locale } = useFormats();
  // A payment that is missing has a line of its own.
  const marks = Object.entries(me?.marks ?? {}).filter(
    ([href]) => !me?.missing || href !== inside.billing.href,
  );
  return (
    <>
      {me?.missing && (
        <PaymentFailedBar
          bill={me.missing}
          today={me.missing.today}
          href={inside.payBill.href}
          locale={locale}
        />
      )}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:py-10">
        <header className="flex flex-col gap-2">
          <h1 className="wrap-anywhere font-extrabold text-3xl tracking-tight sm:text-4xl">
            {inside.keys.title}
          </h1>
          <p className="min-h-6 text-pretty text-muted-foreground">
            {me ? leadFor(me) : "Who has which key."}
          </p>
        </header>
        {marks.map(([href, text]) => (
          <Callout key={href} tone="warning" size="sm">
            <a href={href} className="font-medium underline underline-offset-4">
              {text}
            </a>
          </Callout>
        ))}
        <Panels answer={answer}>
          {(keys) => (keys.length === 0 ? <NoKeys /> : <Board keys={keys} />)}
        </Panels>
      </div>
    </>
  );
}

function Board({ keys }: { keys: readonly Key[] }) {
  const { locale, timeZone } = useFormats();
  return (
    // Two in a row on a phone, four at most, and one where the text is so large that words would be cut into letters.
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,max(7rem,22%)),1fr))] gap-x-3 gap-y-6 rounded-xs border-8 border-wood-edge bg-wood px-3 pt-5 pb-7 sm:gap-x-6 sm:px-6">
      {keys.map(({ id, name, holder, since }) => (
        <li key={id} className="flex min-w-0 flex-col items-center">
          <Hook isEmpty={holder !== null} />
          <div className="w-full flex-1 rounded-xs bg-paper px-3 py-2.5 text-center text-ink shadow-sm">
            <p className="wrap-anywhere font-bold">{name}</p>
            <p className="wrap-anywhere text-ink-soft text-sm">
              {holder === null
                ? "Here"
                : `${holder}, ${since ? sinceWhen(since, locale, timeZone) : "for good"}`}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Hook({ isEmpty }: { isEmpty: boolean }) {
  return (
    <svg viewBox="0 0 80 100" aria-hidden="true" className="h-24 w-20 shrink-0">
      <ellipse cx="40" cy="12" rx="9" ry="9" fill="var(--wood-edge)" />
      <path
        fill="none"
        stroke="oklch(0.3 0.02 60)"
        strokeWidth="5"
        strokeLinecap="round"
        d="M40 10v12q0 9 9 9"
      />
      {!isEmpty && (
        <g fill="none" stroke="var(--brass)" strokeWidth="6">
          <circle cx="40" cy="38" r="12" />
          <path d="M40 50v44M40 90h12M40 78h9" />
        </g>
      )}
    </svg>
  );
}

function NoKeys() {
  const { me } = useSession();
  const isManager = me?.rights.includes("manage");
  return (
    <div className="flex flex-col items-center gap-4 rounded-xs border-8 border-wood-edge bg-wood px-4 py-10">
      <div className="flex max-w-md flex-col items-center gap-3 rounded-xs bg-paper px-6 py-5 text-center text-ink shadow-sm">
        <h2 className="wrap-anywhere font-bold text-xl">The board is still empty</h2>
        <p className="text-pretty">
          {isManager
            ? "Bring in the people first. Then hang up a key for each door that you share."
            : "Nobody has hung up a key for you yet."}
        </p>
        {isManager && (
          <a
            href={inside.members.href}
            className={buttonVariants({ className: "h-auto min-h-10 whitespace-normal" })}
          >
            Invite people
          </a>
        )}
      </div>
    </div>
  );
}
