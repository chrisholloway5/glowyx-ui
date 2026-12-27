"use client";

import { Button, Link } from "glowyx-ui";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { labels as ours } from "@/components/contact-booking/contact-booking-data";
import {
  type Booking,
  ContactBookingForm,
  type ContactBookingFormProps,
} from "@/components/contact-booking/contact-booking-form";
import { talk as words } from "@/content/forms";
import { book, freeTimes, isPretend } from "@/lib/server";
import { sketchIn } from "@/lib/stair";

export interface TalkProps extends Pick<ContactBookingFormProps, "host" | "headingLevel"> {
  /** What a link may name behind ?about=, with the name that people read. */
  about: Readonly<Record<string, string>>;
}

const labels = isPretend ? { ...ours, ...words.pretend } : ours;

/** The free times and the form. What somebody was looking at before goes along: a service, or their own stair. */
export function Talk(props: TalkProps) {
  // The page is made without knowing what stands behind the ? of its address.
  return (
    <Suspense fallback={<Form {...props} along={[]} />}>
      <Asked {...props} />
    </Suspense>
  );
}

function Asked(props: TalkProps) {
  const asked = useSearchParams();
  const service = asked.get("about");
  const name = service && Object.hasOwn(props.about, service) ? props.about[service] : undefined;
  const stair = sketchIn(asked.get("stair"));
  const along = [name, stair && words.stair(stair)].filter((each) => each !== undefined);
  return <Form {...props} along={along} />;
}

function Form({ about: _, along, ...props }: TalkProps & { along: readonly string[] }) {
  const router = useRouter();
  const path = usePathname();
  const [isBooked, setIsBooked] = useState(false);
  async function send(booking: Booking, details: { signal: AbortSignal }) {
    const message = [...along, booking.message].filter(Boolean).join("\n");
    const answer = await book({ ...booking, message }, details);
    if (!answer) setIsBooked(true);
    else setIsBooked(!answer.taken && !answer.errors && answer.message === undefined);
    return answer;
  }
  return (
    <>
      {along.length > 0 && (
        <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-foreground border-s-4 bg-muted px-4 py-3">
          <p className="min-w-0 flex-1 basis-60 text-pretty">
            {words.along} <strong>{along.join(". ")}</strong>
          </p>
          {!isBooked && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.replace(path, { scroll: false })}
            >
              {words.leaveOut}
            </Button>
          )}
        </div>
      )}
      <ContactBookingForm {...props} getTimes={freeTimes} book={send} labels={labels} />
    </>
  );
}

/** For a browser that runs no scripts: how else to find a time. */
export function TalkWithoutScripts({ phone, email }: { phone: string; email: string }) {
  return (
    <p className="hidden max-w-[50ch] text-pretty text-lg noscript:block">
      {words.noScript}{" "}
      <Link href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="whitespace-nowrap">
        {phone}
      </Link>{" "}
      <Link href={`mailto:${email}`}>{email}</Link>
    </p>
  );
}
