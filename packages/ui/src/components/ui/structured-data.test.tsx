import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  articleSchema,
  breadcrumbSchema,
  courseSchema,
  eventSchema,
  jobSchema,
  productSchema,
  recipeSchema,
  type SchemaJob,
  StructuredData,
  type StructuredDataProps,
} from "./structured-data.js";

const site = "https://brindlemoor.example";
const html = (data: StructuredDataProps["data"]) => renderToString(<StructuredData data={data} />);

/** What a search engine reads. */
function read(data: StructuredDataProps["data"]) {
  const page = new DOMParser().parseFromString(html(data), "text/html");
  const script = page.querySelector('script[type="application/ld+json"]');
  return script ? JSON.parse(script.textContent ?? "") : null;
}

afterEach(() => vi.restoreAllMocks());

describe("StructuredData", () => {
  it("keeps a closing script tag in a title as text", () => {
    const name = "</script><script>alert(1)</script> & <!-- \u2028\u2029";
    const page = new DOMParser().parseFromString(html({ "@type": "Thing", name }), "text/html");
    expect(page.querySelectorAll("script")).toHaveLength(1);
    expect(read({ "@type": "Thing", name }).name).toBe(name);
    expect(html({ name }).match(/[<>&\u2028\u2029]/g)).toHaveLength(4); // The element's own.
  });

  it("leaves out what is empty, and keeps 0 and false", () => {
    expect(
      read({
        "@type": "Thing",
        a: undefined,
        b: "",
        c: [undefined, "", null],
        d: { "@type": "Place", name: " " },
        e: [null, "x"],
        zero: 0,
        no: false,
      }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "Thing",
      e: ["x"],
      zero: 0,
      no: false,
    });
  });

  it("puts several into one element", () => {
    const both = read([{ "@type": "A", name: "a" }, null, { "@type": "B", name: "b" }]);
    expect(both["@graph"]).toEqual([
      { "@type": "A", name: "a" },
      { "@type": "B", name: "b" },
    ]);
    expect(read([null, { "@type": "A", name: "a" }])["@type"]).toBe("A");
  });

  it("writes nothing for nothing", () => {
    for (const data of [null, undefined, [], [null], {}, { "@type": "Event" }]) {
      expect(html(data)).toBe("");
    }
  });

  it("says nothing in the console when a browser draws it", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<StructuredData data={{ "@type": "Thing", name: "x" }} />);
    expect(error).not.toHaveBeenCalled();
  });
});

describe("eventSchema", () => {
  const event = {
    title: "Repair café",
    href: "/events/repair",
    start: "2026-07-04T14:00",
    end: "2026-07-04T17:00",
    timeZone: "Europe/London",
    place: { name: "Town hall", address: { lines: ["1 High Street"], city: "Brindlemoor" } },
  };

  it("has the offset of the place's clocks", () => {
    expect(read(eventSchema(event, { site }))).toMatchObject({
      url: `${site}/events/repair`,
      startDate: "2026-07-04T14:00:00+01:00",
      endDate: "2026-07-04T17:00:00+01:00",
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        address: { streetAddress: "1 High Street", addressLocality: "Brindlemoor" },
      },
    });
    const start = (time: string, timeZone?: string) =>
      eventSchema({ title: "x", start: time, timeZone }).startDate;
    expect(start("2026-07-04", "Europe/London")).toBe("2026-07-04");
    expect(start("2026-07-04T14:00")).toBe("2026-07-04T14:00");
    expect(start("2026-01-04T17:30:00Z", "America/St_Johns")).toBe("2026-01-04T14:00:00-03:30");
    expect(start("next Saturday", "Europe/London")).toBeUndefined();
    expect(start("next Saturday")).toBeUndefined();
  });

  it("carries the status of a cancelled and of a moved one", () => {
    const status = (more: object) => read(eventSchema({ ...event, ...more }));
    expect(status({ status: "cancelled" }).eventStatus).toBe("https://schema.org/EventCancelled");
    expect(status({ status: "moved", previousStart: "2026-06-06T14:00" })).toMatchObject({
      eventStatus: "https://schema.org/EventRescheduled",
      previousStartDate: "2026-06-06T14:00:00+01:00",
    });
  });

  it("tells a place from the net, and from both", () => {
    const both = read(eventSchema({ ...event, online: true }, { site }));
    expect(both.eventAttendanceMode).toMatch(/MixedEvent/);
    expect(both.location[1]).toEqual({ "@type": "VirtualLocation", url: `${site}/events/repair` });
    const left = read(eventSchema({ ...event, status: "online" }, { site }));
    expect(left.eventAttendanceMode).toMatch(/OnlineEvent/);
    expect(left.location).toEqual({ "@type": "VirtualLocation", url: `${site}/events/repair` });
  });

  it("takes the null of a database for what isn't known", () => {
    const empty = {
      place: { name: "Town hall", address: null },
      host: null,
      offer: null,
    } as object;
    expect(read(eventSchema({ ...event, ...empty, picture: null } as typeof event))).toMatchObject({
      location: { "@type": "Place", name: "Town hall" },
      startDate: "2026-07-04T14:00:00+01:00",
    });
  });

  it("has a price only when there is one", () => {
    const offers = (offer: object) => read(eventSchema({ ...event, offer })).offers;
    expect(offers({ price: 0, currency: "GBP" })).toMatchObject({ price: 0, priceCurrency: "GBP" });
    expect(offers({ price: null, currency: "GBP" })).toBeUndefined();
    expect(offers({ stock: "sold-out", currency: "GBP" })).toEqual({
      "@type": "Offer",
      availability: "https://schema.org/SoldOut",
      url: "/events/repair",
    });
  });
});

describe("jobSchema", () => {
  const job: SchemaJob = {
    title: "Support",
    description: "<p>Help people.</p>",
    company: { name: "Tolmere", href: "/" },
    posted: "2026-03-01",
    timeZone: "Europe/Vienna",
  };

  it("gives a job its last day whole, and none when there is none", () => {
    expect(read(jobSchema({ ...job, closes: "2026-03-31" })).validThrough).toBe(
      "2026-03-31T23:59:59+02:00",
    );
    expect(read(jobSchema(job))).not.toHaveProperty("validThrough");
    expect(read(jobSchema(job))).not.toHaveProperty("baseSalary");
  });

  it("writes nothing for a closed one, by the company's clock", () => {
    expect(html(jobSchema({ ...job, closed: true }))).toBe("");
    const closing = { ...job, closes: "2026-03-31" };
    expect(jobSchema(closing, { now: Date.parse("2026-03-31T21:59:00Z") })).not.toBeNull();
    expect(jobSchema(closing, { now: Date.parse("2026-03-31T22:00:00Z") })).toBeNull();
  });

  it("says what it pays and where one may live", () => {
    const pay = { min: 38_000, max: 44_000, currency: "EUR", per: "year" } as const;
    const kind = ["full-time", "part-time"] as const;
    expect(
      read(jobSchema({ ...job, pay, kind, remote: true, countries: ["Austria"] })),
    ).toMatchObject({
      employmentType: ["FULL_TIME", "PART_TIME"],
      jobLocationType: "TELECOMMUTE",
      applicantLocationRequirements: [{ "@type": "Country", name: "Austria" }],
      baseSalary: {
        currency: "EUR",
        value: { minValue: 38_000, maxValue: 44_000, unitText: "YEAR" },
      },
    });
  });
});

describe("the others", () => {
  it("reads an article", () => {
    expect(
      read(
        articleSchema(
          {
            title: "A boat",
            href: "/boat",
            published: "2026-03-01T23:30:00Z",
            authors: [{ id: "n", name: "Noor", href: "/noor" }],
            topics: [],
            words: 0,
          },
          { site, timeZone: "Europe/Vienna", publisher: "Pellwick" },
        ),
      ),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "A boat",
      url: `${site}/boat`,
      mainEntityOfPage: `${site}/boat`,
      datePublished: "2026-03-02T00:30:00+01:00",
      author: [{ "@type": "Person", name: "Noor", url: `${site}/noor` }],
      publisher: { "@type": "Organization", name: "Pellwick" },
    });
  });

  it("numbers a trail, whose last page needs no address", () => {
    const trail = read(
      breadcrumbSchema([{ label: "Start", href: "/" }, { label: "Boats" }], { site }),
    );
    expect(trail.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Start", item: `${site}/` },
      { "@type": "ListItem", position: 2, name: "Boats" },
    ]);
    expect(breadcrumbSchema([{ label: "Start" }])).toBeNull();
  });

  it("has an instance for each date of a course, or one without", () => {
    const course = { title: "Bookbinding", minutes: 540, offer: { price: 240, currency: "GBP" } };
    expect(read(courseSchema(course))).toMatchObject({
      offers: [{ price: 240, category: "Paid" }],
      hasCourseInstance: [{ courseMode: "Online", courseWorkload: "PT9H" }],
    });
    const dates = [{ start: "2026-04-01" }, { start: "2026-06-01" }];
    const held = read(courseSchema({ ...course, dates, place: { name: "The school" } }));
    expect(held.hasCourseInstance.map((one: { startDate: string }) => one.startDate)).toEqual([
      "2026-04-01",
      "2026-06-01",
    ]);
    expect(held.hasCourseInstance[0]).toMatchObject({
      courseMode: "Onsite",
      location: { name: "The school" },
    });
  });

  it("invents no rating and no price", () => {
    const lamp = { title: "Lamp", picture: "/lamp.jpg" };
    expect(read(productSchema({ ...lamp, rating: { value: 0, count: 0 } }, { site }))).toEqual({
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Lamp",
      image: [`${site}/lamp.jpg`],
    });
    const sold = { price: "89.00", currency: "EUR", stock: "low" } as const;
    expect(read(productSchema({ ...lamp, offer: sold })).offers).toMatchObject({
      price: "89.00",
      availability: "https://schema.org/LimitedAvailability",
    });
  });

  it("reads a recipe, and instructions without a stove", () => {
    const stew = {
      title: "Bean stew",
      prepMinutes: 20,
      totalMinutes: 80,
      ingredients: ["400 g white beans"],
      steps: ["Soak the beans.", { title: "Cook", text: "Cook them for an hour." }],
    };
    expect(read(recipeSchema(stew))).toMatchObject({
      "@type": "Recipe",
      prepTime: "PT20M",
      totalTime: "PT1H20M",
      recipeIngredient: ["400 g white beans"],
      recipeInstructions: [
        { "@type": "HowToStep", text: "Soak the beans." },
        { "@type": "HowToStep", name: "Cook", text: "Cook them for an hour." },
      ],
    });
    expect(
      read(recipeSchema({ ...stew, kind: "instructions", tools: ["Whetstone"] })),
    ).toMatchObject({
      "@type": "HowTo",
      supply: [{ "@type": "HowToSupply", name: "400 g white beans" }],
      tool: [{ "@type": "HowToTool", name: "Whetstone" }],
      step: [{}, { name: "Cook" }],
    });
  });
});
