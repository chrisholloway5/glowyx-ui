"use client";

import {
  DateSettingsProvider,
  formatDate,
  formatTimeOfDay,
  monthRows,
  toWallTime,
  useDateSettings,
  weekdayNames,
} from "glowyx-ui";

function Departure({ at }: { at: string }) {
  const { locale, timeZone, hourCycle } = useDateSettings();
  const wall = toWallTime(at, timeZone);
  return (
    <p>
      Your train leaves on{" "}
      <time dateTime={at} className="font-medium" suppressHydrationWarning>
        {formatDate(wall.slice(0, 10), { locale, dateStyle: "long" })} at{" "}
        {formatTimeOfDay(wall, { locale, hourCycle })}
      </time>
      .
    </p>
  );
}

function Month({ month }: { month: string }) {
  const { locale, weekStartsOn } = useDateSettings();
  const short = weekdayNames(locale, "short", weekStartsOn);
  const long = weekdayNames(locale, "long", weekStartsOn);
  return (
    <table className="w-full table-fixed text-center tabular-nums">
      <caption className="pb-2 text-start font-medium" suppressHydrationWarning>
        {formatDate(month, { locale, dateStyle: "long" })}
      </caption>
      <thead>
        <tr className="text-muted-foreground text-xs">
          {short.map((name, i) => (
            <th
              key={name}
              scope="col"
              abbr={long[i]}
              className="py-1.5 font-normal"
              suppressHydrationWarning
            >
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {monthRows(month, weekStartsOn).map((week) => (
          <tr key={week[0]}>
            {week.map((date) => (
              <td key={date} className="py-1.5">
                {date.startsWith(month) ? Number(date.slice(8)) : null}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function UseDateSettingsApp() {
  return (
    <DateSettingsProvider locale="en-GB" timeZone="Europe/London" weekStartsOn={1} hourCycle={24}>
      <div className="flex w-full max-w-xs flex-col gap-6 text-sm">
        <Departure at="2026-12-24T14:05:00Z" />
        <Month month="2026-12" />
      </div>
    </DateSettingsProvider>
  );
}
