import { describe, expect, it } from "vitest";
import { type IcsEvent, type IcsOptions, icsBlob, toIcs } from "./ics.js";
import { listOccurrences, parseRecurrence, type RecurrenceRule } from "./recurrence.js";
import { toInstant } from "./time-zone.js";

const yoga: IcsEvent = {
  id: "1",
  title: "Yoga",
  start: "2026-12-24T09:00:00Z",
  end: "2026-12-24T10:00:00Z",
};
const file = (events: Partial<IcsEvent>[], more: Partial<IcsOptions> = {}) =>
  toIcs(
    events.map((event, i) => ({ ...yoga, id: String(i + 1), ...event })),
    { domain: "studio.example", now: "2026-12-01T08:00:00Z", ...more },
  );

// ---- A reader that takes nothing but what RFC 5545 allows.

interface Part {
  name: string;
  lines: { name: string; params: Record<string, string>; value: string }[];
  parts: Part[];
}

const bytesOf = (text: string) => new TextEncoder().encode(text).length;

function read(text: string): Part {
  expect(text.endsWith("\r\n")).toBe(true);
  const raw = text.slice(0, -2).split("\r\n");
  for (const line of raw) {
    expect(line).not.toMatch(/[\r\n]/);
    expect(line).not.toMatch(/\p{Cs}/u);
    expect(bytesOf(line)).toBeLessThanOrEqual(75);
  }
  const top: Part = { name: "", lines: [], parts: [] };
  const open = [top];
  for (const line of raw.join("\r\n").replaceAll("\r\n ", "").split("\r\n")) {
    const param = /;([A-Z-]+)=("[^"\p{Cc}]*"|[^";:,\p{Cc}]*)/gu;
    const found =
      /^([A-Z-]+)((?:;[A-Z-]+=(?:"[^"\p{Cc}]*"|[^";:,\p{Cc}]*))*):((?:[^\p{Cc}]|\t)*)$/u.exec(line);
    if (!found) throw new Error(`Not a line: ${line}`);
    const [, name = "", rest = "", value = ""] = found;
    const params = Object.fromEntries([...rest.matchAll(param)].map(([, key, own]) => [key, own]));
    const inside = open.at(-1) as Part;
    if (name === "BEGIN") {
      const part = { name: value, lines: [], parts: [] };
      inside.parts.push(part);
      open.push(part);
    } else if (name === "END") {
      expect(inside.name).toBe(value);
      open.pop();
    } else inside.lines.push({ name, params, value });
  }
  expect(open).toHaveLength(1);
  expect(top.parts).toHaveLength(1);
  const calendar = top.parts[0] as Part;
  expect(calendar.name).toBe("VCALENDAR");
  expect(valueIn(calendar, "VERSION")).toBe("2.0");
  expect(valueIn(calendar, "PRODID")).toBeTruthy();
  // One component at least, and each event has what it must have once.
  expect(calendar.parts.length).toBeGreaterThan(0);
  const zones = calendar.parts.filter((part) => part.name === "VTIMEZONE");
  const zoneNames = zones.map((zone) => valueIn(zone, "TZID"));
  expect(new Set(zoneNames).size).toBe(zones.length);
  for (const event of eventsOf(calendar)) {
    for (const needed of ["UID", "DTSTAMP", "DTSTART"]) {
      expect(event.lines.filter((line) => line.name === needed)).toHaveLength(1);
    }
    expect(valueIn(event, "DTSTAMP")).toMatch(/^\d{8}T\d{6}Z$/);
    for (const { params } of event.lines) if (params.TZID) expect(zoneNames).toContain(params.TZID);
  }
  return calendar;
}

const lineOf = (part: Part | undefined, name: string) =>
  part?.lines.find((line) => line.name === name);
const valueIn = (part: Part | undefined, name: string) => lineOf(part, name)?.value;
const eventsOf = (calendar: Part) => calendar.parts.filter((part) => part.name === "VEVENT");
const firstEvent = (...args: Parameters<typeof file>) => eventsOf(read(file(...args)))[0] as Part;
/** With its parameters, as it stands in the file. */
const written = (part: Part | undefined, name: string) => {
  const line = lineOf(part, name);
  if (!line) return undefined;
  const params = Object.entries(line.params).map(([key, value]) => `;${key}=${value}`);
  return `${params.join("")}:${line.value}`;
};
const textOf = (value = "") =>
  value.replace(/\\(.)/g, (_, sign: string) => (/n/i.test(sign) ? "\n" : sign));
/** "20261224T090000" as "2026-12-24T09:00:00". */
const wallOf = (value = "") =>
  value.replace(/^(\d{4})(\d\d)(\d\d)(T)?(\d\d)?(\d\d)?(\d\d)?/, (_, y, m, d, t, h, min, s) =>
    t ? `${y}-${m}-${d}T${h}:${min}:${s}` : `${y}-${m}-${d}`,
  );

/** Gives the moment of a time on the wall, by nothing but the file's own description of the zone. */
function clockOf(zone: Part | undefined): (wall: string) => string {
  const offsetOf = (part: Part, name: string) => {
    const [, sign, hours, minutes] =
      /^([+-])(\d\d)(\d\d)$/.exec(valueIn(part, name) ?? "") ?? expect.fail(name);
    return (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(minutes));
  };
  const onsets = (zone?.parts ?? []).flatMap((part) => {
    expect(["STANDARD", "DAYLIGHT"]).toContain(part.name);
    offsetOf(part, "TZOFFSETFROM");
    const start = wallOf(valueIn(part, "DTSTART"));
    const text = valueIn(part, "RRULE");
    const rule = text && (parseRecurrence(text) as RecurrenceRule);
    // Some apps read only the first of a list of dates.
    expect(lineOf(part, "RDATE")).toBeUndefined();
    const all = rule ? listOccurrences({ start, rule }, start, "2040-01-01") : [start];
    return [...all].map((at) => ({ at, offset: offsetOf(part, "TZOFFSETTO") }));
  });
  onsets.sort((a, b) => b.at.localeCompare(a.at));
  return (wall) => {
    const last = onsets.find(({ at }) => at <= wall);
    if (!last) throw new Error(`Nothing says what the clocks show at ${wall}`);
    return new Date(Date.parse(`${wall}Z`) - last.offset * 60_000).toISOString();
  };
}

// ----

describe("toIcs", () => {
  it("folds long lines by bytes without cutting a character", () => {
    const description =
      "Fünf Übungen für den Rücken 🧘🏽‍♀️ und danach grüner Tee, çay ve sohbet 茶。".repeat(9);
    for (let shift = 0; shift < 8; shift++) {
      const text = "x".repeat(shift) + description;
      expect(textOf(valueIn(firstEvent([{ description: text }]), "DESCRIPTION"))).toBe(text);
    }
    // A line of 75 bytes stays whole, and one more breaks it.
    const line = (length: number) =>
      file([{ title: "x".repeat(length - "SUMMARY:".length) }]).match(/SUMMARY:x+(\r\n x+)?/)?.[0];
    expect(line(75)).not.toContain("\r\n");
    expect(line(76)).toBe(`SUMMARY:${"x".repeat(67)}\r\n x`);
  });

  it("writes an all-day event's end one day later", () => {
    const event = firstEvent([{ start: "2026-12-30", end: "2026-12-31" }]);
    expect(written(event, "DTSTART")).toBe(";VALUE=DATE:20261230");
    expect(written(event, "DTEND")).toBe(";VALUE=DATE:20270101");
    const one = firstEvent([{ start: "2028-02-28", end: "2028-02-28" }]);
    expect(written(one, "DTEND")).toBe(";VALUE=DATE:20280229");
  });

  it("writes one with a time in UTC", () => {
    const event = firstEvent([
      { start: "2026-07-01T14:00:00+02:00", end: "2026-07-01T15:30:00+02:00" },
    ]);
    expect(written(event, "DTSTART")).toBe(":20260701T120000Z");
    expect(written(event, "DTEND")).toBe(":20260701T133000Z");
  });

  it("leaves times without a zone on every reader's clock, unless it is told their zone", () => {
    const times = { start: "2026-07-01T14:00", end: "2026-07-01T15:30:20" };
    const free = firstEvent([times]);
    expect(written(free, "DTSTART")).toBe(":20260701T140000");
    expect(written(free, "DTEND")).toBe(":20260701T153020");
    const inBerlin = firstEvent([times], { timeZone: "Europe/Berlin" });
    expect(written(inBerlin, "DTSTART")).toBe(":20260701T120000Z");
    const ownZone = { ...times, timeZone: "Asia/Tokyo" };
    expect(written(firstEvent([ownZone], { timeZone: "Europe/Berlin" }), "DTSTART")).toBe(
      ":20260701T050000Z",
    );
  });

  it("writes a repeated event with its zone and rules", () => {
    const text = file(
      [
        {
          start: "2026-12-24T08:00:00Z",
          end: "2026-12-24T09:30:00Z",
          recurrence: { frequency: "weekly", interval: 1, weekdays: [1, 4], until: "2027-06-30" },
          except: ["2026-12-31", "2027-01-04"],
        },
      ],
      { timeZone: "Europe/Berlin" },
    );
    const calendar = read(text);
    const [event] = eventsOf(calendar);
    expect(written(event, "DTSTART")).toBe(";TZID=Europe/Berlin:20261224T090000");
    expect(written(event, "DTEND")).toBe(";TZID=Europe/Berlin:20261224T103000");
    expect(written(event, "RRULE")).toBe(":FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270630T215959Z");
    expect(written(event, "EXDATE")).toBe(";TZID=Europe/Berlin:20261231T090000,20270104T090000");
    // The two changes of a year, each with the rule by which it comes again.
    expect(text.replaceAll("\r\n", "\n")).toContain(`BEGIN:VTIMEZONE
TZID:Europe/Berlin
BEGIN:DAYLIGHT
DTSTART:20250330T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
END:DAYLIGHT
BEGIN:STANDARD
DTSTART:20251026T030000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
END:STANDARD
END:VTIMEZONE
`);
  });

  it.each([
    "Europe/Berlin",
    "America/New_York",
    "America/St_Johns",
    // The clocks change on the first Sunday after the first Saturday.
    "America/Santiago",
    // Half an hour.
    "Australia/Lord_Howe",
    // Winter time in the month of Ramadan, which is another one each year.
    "Africa/Casablanca",
    // Never.
    "Asia/Kathmandu",
    "UTC",
  ])("describes %s so that each date is at the right moment", (timeZone) => {
    const start = "2026-01-05T09:00:00";
    const rule: RecurrenceRule = { frequency: "weekly", interval: 1 };
    const calendar = read(
      file([{ start, end: "2026-01-05T10:00:00", recurrence: rule, timeZone }]),
    );
    const [zone] = calendar.parts;
    expect(valueIn(zone, "TZID")).toBe(timeZone);
    const momentOf = clockOf(zone);
    for (const wall of listOccurrences({ start, rule }, start, "2036-01-01")) {
      expect(momentOf(wall)).toBe(toInstant(wall, timeZone));
    }
  });

  it("describes a zone that has given up its summer time, from an event before that on", () => {
    const start = "2009-06-01T09:00:00";
    const rule: RecurrenceRule = { frequency: "monthly", interval: 1 };
    const calendar = read(
      file([{ start, end: start, recurrence: rule, timeZone: "Europe/Moscow" }]),
    );
    const momentOf = clockOf(calendar.parts[0]);
    for (const wall of listOccurrences({ start, rule }, start, "2036-01-01")) {
      expect(momentOf(wall)).toBe(toInstant(wall, "Europe/Moscow"));
    }
  });

  it("describes each zone once, from the earliest event in it on", () => {
    const daily: RecurrenceRule = { frequency: "daily", interval: 1 };
    const at = (start: string, timeZone: string) => ({
      ...{ start, end: start, recurrence: daily, timeZone },
    });
    const calendar = read(
      file([
        at("2026-05-01T09:00", "Europe/Paris"),
        at("2019-05-01T09:00", "Europe/Paris"),
        at("2026-05-01T09:00", "Asia/Tokyo"),
        // A single one needs none.
        { start: "2026-05-01T09:00", end: "2026-05-01T10:00", timeZone: "America/Lima" },
      ]),
    );
    expect(calendar.parts.map(({ name }) => name)).toEqual([
      ...["VTIMEZONE", "VTIMEZONE", "VEVENT", "VEVENT", "VEVENT", "VEVENT"],
    ]);
    expect(clockOf(calendar.parts[0])("2019-05-01T09:00:00")).toBe("2019-05-01T07:00:00.000Z");
  });

  it("writes the end of a rule in the form of the event", () => {
    const rule: RecurrenceRule = { frequency: "daily", interval: 2, until: "2027-01-31" };
    const allDay = firstEvent([
      { start: "2026-12-24", end: "2026-12-25", recurrence: rule, except: ["2026-12-26"] },
    ]);
    expect(valueIn(allDay, "RRULE")).toBe("FREQ=DAILY;INTERVAL=2;UNTIL=20270131");
    expect(written(allDay, "EXDATE")).toBe(";VALUE=DATE:20261226");
    // On every reader's own clock.
    const free = firstEvent([
      {
        ...{ start: "2026-12-24T09:00", end: "2026-12-24T10:00" },
        ...{ recurrence: rule, except: ["2026-12-26"] },
      },
    ]);
    expect(valueIn(free, "RRULE")).toBe("FREQ=DAILY;INTERVAL=2;UNTIL=20270131T235959");
    expect(written(free, "EXDATE")).toBe(":20261226T090000");
  });

  it("takes a rule as a text too, but nothing beside it", () => {
    const day = { start: "2026-12-24", end: "2026-12-24" };
    const unusual = "RRULE:FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1";
    expect(valueIn(firstEvent([{ ...day, recurrence: unusual }]), "RRULE")).toBe(unusual.slice(6));
    expect(() =>
      file([{ ...day, recurrence: "FREQ=DAILY\r\nATTACH:https://evil.example" }]),
    ).toThrow(/event "1".*FREQ=DAILY/);
  });

  it("escapes commas, semicolons and new lines", () => {
    const words = "Tea, cake; a\\b\r\nBring: a mat\nand\rsocks\ttoo";
    const event = firstEvent([{ title: words, description: words, location: words }]);
    expect(valueIn(event, "SUMMARY")).toBe(
      "Tea\\, cake\\; a\\\\b\\nBring: a mat\\nand\\nsocks\ttoo",
    );
    for (const name of ["SUMMARY", "DESCRIPTION", "LOCATION"]) {
      expect(textOf(valueIn(event, name))).toBe("Tea, cake; a\\b\nBring: a mat\nand\nsocks\ttoo");
    }
  });

  it("lets no text begin a line of its own, and cuts what no file may hold", () => {
    const evil = "x\u2028y\u0000\u0007\u009F\uD800\r\nATTACH:https://evil.example";
    const calendar = read(
      file(
        [
          {
            ...{ id: evil, title: evil, description: evil, location: evil },
            url: "https://studio.example/a\r\nATTACH:b",
            organizer: { name: `"${evil}";:,`, email: "anna@studio.example" },
            attendees: [{ email: "x@y.example\r\nATTACH:b" }],
          },
        ],
        { name: evil, productId: evil, domain: evil },
      ),
    );
    const [event] = eventsOf(calendar);
    const names = [...calendar.lines, ...(event?.lines ?? [])].map(({ name }) => name);
    expect(names).not.toContain("ATTACH");
    expect(names).not.toContain("ATTENDEE");
    expect(textOf(valueIn(event, "SUMMARY"))).toBe("x\ny\nATTACH:https://evil.example");
    expect(valueIn(event, "URL")).toBe("https://studio.example/aATTACH:b");
  });

  it("gives an event its id with the domain, and leaves one from elsewhere as it is", () => {
    const calendar = read(file([{ id: "yoga/7" }, { id: "abc@other.example" }]));
    expect(eventsOf(calendar).map((event) => valueIn(event, "UID"))).toEqual([
      "yoga/7@studio.example",
      "abc@other.example",
    ]);
    expect(() => file([{ id: "a" }, { id: "a" }])).toThrow(/two events.*"a"/i);
  });

  it("names the calendar, the program and what to do with it", () => {
    const calendar = read(file([{}], { name: "Courses, spring", method: "REQUEST" }));
    expect(textOf(valueIn(calendar, "NAME"))).toBe("Courses, spring");
    expect(textOf(valueIn(calendar, "X-WR-CALNAME"))).toBe("Courses, spring");
    expect(valueIn(calendar, "METHOD")).toBe("REQUEST");
    expect(valueIn(calendar, "PRODID")).toBe("-//studio.example//Calendar//EN");
    expect(valueIn(read(file([{}], { productId: "-//Me//EN" })), "PRODID")).toBe("-//Me//EN");
    const plain = read(file([{}]));
    expect(["METHOD", "NAME"].map((name) => valueIn(plain, name))).toEqual([undefined, undefined]);
    expect(valueIn(eventsOf(plain)[0], "DTSTAMP")).toBe("20261201T080000Z");
    expect(valueIn(eventsOf(plain)[0], "STATUS")).toBeUndefined();
    expect(valueIn(firstEvent([{ sequence: 3 }], { method: "CANCEL" }), "STATUS")).toBe(
      "CANCELLED",
    );
    expect(valueIn(firstEvent([{ sequence: 3 }], { method: "CANCEL" }), "SEQUENCE")).toBe("3");
  });

  it("writes who invites and who is invited, where it is on the web, and a reminder", () => {
    const event = firstEvent([
      {
        organizer: { name: 'Ana "Nita" Ruiz; Yoga', email: "ana@studio.example" },
        attendees: [{ email: "guest@mail.example" }, { name: "Müller", email: "m@mail.example" }],
        url: "https://studio.example/kurse/für dich",
        alarmMinutes: 30,
      },
    ]);
    expect(written(event, "ORGANIZER")).toBe(
      ";CN=\"Ana 'Nita' Ruiz; Yoga\":mailto:ana@studio.example",
    );
    expect(event.lines.filter(({ name }) => name === "ATTENDEE")).toEqual([
      expect.objectContaining({
        params: { ROLE: "REQ-PARTICIPANT", PARTSTAT: "NEEDS-ACTION", RSVP: "TRUE" },
        value: "mailto:guest@mail.example",
      }),
      expect.objectContaining({ params: expect.objectContaining({ CN: '"Müller"' }) }),
    ]);
    expect(valueIn(event, "URL")).toBe("https://studio.example/kurse/f%C3%BCr%20dich");
    expect(valueIn(event, "TRANSP")).toBeUndefined();
    expect(valueIn(firstEvent([{ busy: false }]), "TRANSP")).toBe("TRANSPARENT");
    const [alarm] = event.parts;
    expect(alarm?.name).toBe("VALARM");
    expect(["ACTION", "TRIGGER", "DESCRIPTION"].map((name) => valueIn(alarm, name))).toEqual([
      ...["DISPLAY", "-PT30M", "Yoga"],
    ]);
    // At the start, and after it.
    const triggers = [0, -10].map((alarmMinutes) =>
      valueIn(firstEvent([{ alarmMinutes }]).parts[0], "TRIGGER"),
    );
    expect(triggers).toEqual(["PT0M", "PT10M"]);
  });

  it("writes only addresses that lead to a page", () => {
    for (const url of ["javascript:alert(1)", "/kurse/7", "", "data:text/html,x"]) {
      expect(valueIn(firstEvent([{ url }]), "URL")).toBeUndefined();
    }
  });

  it("gives an event without a length no end", () => {
    const { start } = yoga;
    expect(valueIn(firstEvent([{ start, end: start }]), "DTEND")).toBeUndefined();
    expect(valueIn(firstEvent([{ start, end: "2026-12-24T08:00:00Z" }]), "DTEND")).toBeUndefined();
    const days = firstEvent([{ start: "2026-12-24", end: "2026-12-20" }]);
    expect(valueIn(days, "DTEND")).toBe("20261225");
  });

  it("says which event it can't write", () => {
    const wrong: [Partial<IcsEvent>, RegExp][] = [
      [{ start: "24.12.2026" }, /event "1".*"24\.12\.2026"/],
      [{ start: "2026-12-24" }, /event "1".*"2026-12-24".*"2026-12-24T10:00:00Z"/],
      [{ start: "2026-02-30T09:00", end: "2026-02-30T10:00" }, /event "1".*"2026-02-30T09:00"/],
      [{ start: "2026-12-24T09:00T\r\nATTACH:x", end: "2026-12-24T10:00" }, /event "1"/],
      [{ start: "2026-12-24T25:00", end: "2026-12-24T26:00" }, /event "1"/],
      [{ recurrence: { frequency: "daily", interval: 1 } }, /event "1".*timeZone/],
      [
        {
          ...{ start: "2026-12-24", end: "2026-12-24" },
          ...{ recurrence: { frequency: "daily", interval: 1 }, except: ["24.12.2026"] },
        },
        /event "1".*"24\.12\.2026"/,
      ],
    ];
    for (const [event, message] of wrong) expect(() => file([event])).toThrow(message);
    expect(() =>
      file([{ timeZone: "Berlin", start: "2026-12-24T09:00", end: "2026-12-24T10:00" }]),
    ).toThrow(/Berlin/);
  });

  it("gives a valid calendar without any events", () => {
    const calendar = read(file([]));
    expect(eventsOf(calendar)).toHaveLength(0);
  });

  it("gives a file that a strict parser reads back to the same events", () => {
    const events: IcsEvent[] = [
      { ...yoga, id: "a", title: "Grüße; & <b>Tee</b>, 10 €", description: "Zeile 1\nZeile 2" },
      { id: "b", title: "", start: "2026-12-30", end: "2027-01-02" },
      { id: "c", title: "رحلة إلى الجبال", start: "2026-03-29T01:30", end: "2026-03-29T04:00" },
      { id: "d", title: "Same", start: "2026-10-25T00:30:00Z", end: "2026-10-25T01:30:00Z" },
      { id: "e", title: "Same", start: "2026-10-25T00:30:00Z", end: "2026-10-25T01:30:00Z" },
    ];
    const back = eventsOf(read(toIcs(events, { domain: "studio.example" }))).map((event) => {
      const [start, end] = ["DTSTART", "DTEND"].map((name) => wallOf(valueIn(event, name)));
      const isDay = lineOf(event, "DTSTART")?.params.VALUE === "DATE";
      const lastDay = () => new Date(Date.parse(end ?? "") - 86_400_000).toISOString().slice(0, 10);
      return {
        id: valueIn(event, "UID")?.replace("@studio.example", ""),
        title: textOf(valueIn(event, "SUMMARY")),
        start,
        end: isDay ? lastDay() : end,
        description: lineOf(event, "DESCRIPTION") && textOf(valueIn(event, "DESCRIPTION")),
      };
    });
    expect(back).toEqual(
      events.map(({ id, title, start, end, description }) => ({
        ...{ id, title, description },
        ...{ start: start.length === 16 ? `${start}:00` : start },
        ...{ end: end.length === 16 ? `${end}:00` : end },
      })),
    );
  });

  it("writes a thousand repeated events with one description of their zone", () => {
    const events = Array.from({ length: 1000 }, () => ({
      ...{ start: "2026-12-24T09:00", end: "2026-12-24T10:00" },
      recurrence: { frequency: "weekly", interval: 1 } as const,
    }));
    const calendar = read(file(events, { timeZone: "Europe/Berlin" }));
    expect(calendar.parts).toHaveLength(1001);
  });
});

describe("icsBlob", () => {
  it("is a calendar in UTF-8", async () => {
    const text = file([{ title: "Grüße 🧘" }]);
    const blob = icsBlob(text);
    expect(blob.type).toBe("text/calendar;charset=utf-8");
    expect(blob.size).toBe(bytesOf(text));
  });
});
