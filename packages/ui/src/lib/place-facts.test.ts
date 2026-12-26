import { describe, expect, it } from "vitest";
import type { WeeklyHours } from "./availability-utils.js";
import {
  directionsHref,
  formatPhone,
  type PlaceFacts,
  phoneHref,
  placeSchema,
} from "./place-facts.js";

const place: PlaceFacts = {
  name: "The Copper Ladle",
  kind: "restaurant",
  address: {
    lines: ["4 Mill Lane", "First floor"],
    city: "Leeds",
    postcode: "LS1 4AB",
    country: "GB",
  },
  phone: "+44 113 496 0123",
  email: "table@example.com",
  url: "https://copperladle.example/",
};
const electrician: PlaceFacts = {
  name: "Brightside Electrics",
  kind: "service",
  area: ["Leeds", "Bradford"],
  url: "/",
};
const withHours = (hours: Omit<WeeklyHours, "timeZone">) =>
  placeSchema({ ...place, hours: { timeZone: "Europe/London", ...hours } });
const on = (...days: string[]) => days.map((day) => `https://schema.org/${day}`);
const entry = { "@type": "OpeningHoursSpecification" };

describe("phoneHref", () => {
  it.each([
    ["+44 113 496 0123", "tel:+441134960123"],
    [" (0113) 496-0123 ", "tel:01134960123"],
    ["030/123.456", "tel:030123456"],
    ["+44 (0)20 7946 0958", "tel:+442079460958"],
    ["0044 (0)20 7946 0958", "tel:00442079460958"],
    // Rome's numbers keep their 0 from abroad.
    ["+39 (0)6 1234 5678", "tel:+390612345678"],
    ["0039 (0)6 1234 5678", "tel:00390612345678"],
    ["030 / 1234567", "tel:0301234567"],
    ["03ー1234ー5678", "tel:0312345678"],
    ["(+1) 555-010-0199", "tel:+15550100199"],
    ["112", "tel:112"],
    ["*2700", "tel:*2700"],
    ["\u202a+44\u00a0113 496 0123\u202c", "tel:+441134960123"],
    ["٠١٢ ٣٤٥", "tel:012345"],
  ])("makes a link of %s", (phone, href) => {
    expect(phoneHref(phone)).toBe(href);
  });

  it.each(["ext. 12", "x12", "Extension 12", "#12", ";ext=12"])("keeps the extension %s", (end) => {
    expect(phoneHref(`+1 555 010 0199 ${end}`)).toBe("tel:+15550100199;ext=12");
  });

  it.each(["", "on request", "0800 FLOWERS", "0113 496 0123 or 0113 496 0124", "+", "ext. 12"])(
    "throws on “%s”",
    (phone) => {
      expect(() => phoneHref(phone)).toThrow(RangeError);
    },
  );

  it.each(["0113 496 0123 / 0113 496 0124", "555 0199 / 555 0124"])(
    "throws on two numbers in one: %s",
    (phone) => {
      expect(() => phoneHref(phone)).toThrow(RangeError);
    },
  );

  it.each([
    ["spaces", `1${" ".repeat(100_000)}a`],
    ["brackets", `${"(".repeat(100_000)}a`],
  ])("throws at once on a long row of %s", (_, phone) => {
    const began = performance.now();
    expect(() => phoneHref(phone)).toThrow(RangeError);
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it.each([
    ["slashes", `0301234567${"/".repeat(100_000)}`, "tel:0301234567"],
    ["spaces", `+${" ".repeat(100_000)}49 30 1234567`, "tel:+49301234567"],
  ])("makes a link at once from a number with a long row of %s", (_, phone, href) => {
    const began = performance.now();
    expect(phoneHref(phone)).toBe(href);
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it("invents no link without a number", () => {
    expect(phoneHref(electrician.phone)).toBeUndefined();
  });
});

describe("formatPhone", () => {
  it("keeps the groups and doesn't let them break", () => {
    expect(formatPhone(" +44 113  496-0123 ")).toBe("+44\u00a0113\u00a0496-0123");
    expect(formatPhone(undefined)).toBeUndefined();
  });
});

describe("directionsHref", () => {
  const destination = (href: string | undefined) =>
    new URL(href as string).searchParams.get("destination");

  it("goes to the coordinates, also on the equator", () => {
    expect(destination(directionsHref({ ...place, latitude: 0, longitude: -1.54 }))).toBe(
      "0,-1.54",
    );
  });

  it("goes to the address when a coordinate is missing", () => {
    expect(destination(directionsHref({ ...place, latitude: 53.8 }))).toBe(
      "4 Mill Lane, First floor, LS1 4AB Leeds, United Kingdom",
    );
  });

  it("writes the country in full, since CA is California too", () => {
    const address = { lines: ["12 Bay & Co St #3"], city: "Toronto", region: "ON", country: "CA" };
    expect(destination(directionsHref({ name: "Bay", address }))).toBe(
      "12 Bay & Co St #3, Toronto, ON, Canada",
    );
  });

  it("leads nowhere without a place to go to", () => {
    expect(directionsHref(electrician)).toBeUndefined();
  });

  it("takes another service", () => {
    const make = (target: object) => JSON.stringify(target);
    expect(directionsHref({ name: "Hut", latitude: 47, longitude: 11 }, make)).toBe(
      '{"name":"Hut","latitude":47,"longitude":11}',
    );
  });
});

describe("placeSchema", () => {
  it("says what the record says", () => {
    const { phone, email, url, name } = place;
    expect(placeSchema({ ...place, latitude: 53.8, longitude: -1.54 })).toEqual({
      "@type": "Restaurant",
      name,
      url,
      email,
      telephone: phone,
      address: {
        "@type": "PostalAddress",
        streetAddress: "4 Mill Lane, First floor",
        addressLocality: "Leeds",
        postalCode: "LS1 4AB",
        addressCountry: "GB",
      },
      geo: { "@type": "GeoCoordinates", latitude: 53.8, longitude: -1.54 },
    });
  });

  it("serves an area without an address", () => {
    const sheet = placeSchema(electrician, { site: "https://brightside.example" });
    expect(sheet).toEqual({
      "@type": "LocalBusiness",
      name: "Brightside Electrics",
      url: "https://brightside.example/",
      areaServed: ["Leeds", "Bradford"],
    });
    // A path without the site's address is no reason to take the page down.
    expect(placeSchema(electrician).url).toBe("/");
  });

  it("takes a closer type, and the number for emergencies", () => {
    const dentist = { ...place, kind: "practice", emergencyPhone: "+44 113 496 0199" } as const;
    expect(placeSchema(dentist)["@type"]).toBe("MedicalBusiness");
    expect(placeSchema(dentist, { type: "Dentist" })).toMatchObject({
      "@type": "Dentist",
      contactPoint: { contactType: "emergency", telephone: "+44 113 496 0199" },
    });
  });

  it("writes two spans a day as two entries, and closed days not at all", () => {
    const lunch = { start: "12:00", end: "14:30" };
    const dinner = { start: "18:00", end: "22:00" };
    const { openingHoursSpecification } = withHours({
      week: { 0: [lunch], 1: [], 2: [lunch, dinner], 3: [lunch, dinner] },
    });
    expect(openingHoursSpecification).toEqual([
      {
        ...entry,
        opens: "12:00",
        closes: "14:30",
        dayOfWeek: on("Tuesday", "Wednesday", "Sunday"),
      },
      { ...entry, opens: "18:00", closes: "22:00", dayOfWeek: on("Tuesday", "Wednesday") },
    ]);
  });

  it("writes hours over midnight on the day they begin, and the whole day as open", () => {
    const { openingHoursSpecification } = withHours({
      week: {
        5: [{ start: "18:00", end: "02:00" }],
        6: [{ start: "00:00", end: "00:00" }],
        0: [{ start: "09:00", end: "09:00" }],
      },
    });
    expect(openingHoursSpecification).toEqual([
      { ...entry, opens: "18:00", closes: "02:00", dayOfWeek: on("Friday") },
      { ...entry, opens: "00:00", closes: "23:59", dayOfWeek: on("Saturday") },
    ]);
  });

  it("writes overrides as special hours, the last one for a date", () => {
    const { specialOpeningHoursSpecification } = withHours({
      week: {},
      overrides: [
        { date: "2026-12-24", spans: [] },
        { date: "2026-12-25", spans: [], label: "Christmas Day" },
        { date: "2026-12-24", spans: [{ start: "09:00", end: "14:00" }] },
      ],
    });
    const day = (date: string) => ({ validFrom: date, validThrough: date });
    expect(specialOpeningHoursSpecification).toEqual([
      { ...entry, opens: "09:00", closes: "14:00", ...day("2026-12-24") },
      { ...entry, opens: "00:00", closes: "00:00", name: "Christmas Day", ...day("2026-12-25") },
    ]);
  });
});
