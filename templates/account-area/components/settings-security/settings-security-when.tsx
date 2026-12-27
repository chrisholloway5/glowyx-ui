interface WhenProps {
  /** A moment, such as "2026-06-18T06:55:00Z". */
  at: string;
  locale: string;
  timeZone: string | undefined;
}

/** A moment with its day and its time, so that people can find it in their own calendar. */
export function When({ at, locale, timeZone }: WhenProps) {
  const words = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  });
  return (
    <time dateTime={at} suppressHydrationWarning>
      {words.format(new Date(at))}
    </time>
  );
}
