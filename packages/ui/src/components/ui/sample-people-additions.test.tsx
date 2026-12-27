import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { sampleNow } from "../../lib/sample-series.js";
import { samplePeople } from "./sample-people.js";
import {
  SocialPersonLine,
  sampleGroups,
  sampleTimeBefore,
  socialPeople,
  socialPersonById,
} from "./sample-people-additions.js";

const layla = socialPersonById("layla-haddadin");
const [ada] = socialPeople;
if (!ada || !layla) throw new Error("They aren't there");

describe("socialPeople", () => {
  it("are the sample people in their order, with more about each", () => {
    expect(socialPeople.map(({ id }) => id)).toEqual(samplePeople.map(({ id }) => id));
    socialPeople.forEach((person, at) => {
      const { tone, email, role } = samplePeople[at] ?? ada;
      expect(person).toMatchObject({ tone, email, role });
      expect(person.about).toMatch(/^\p{Lu}.*\.$/u);
    });
  });

  it("have a handle each, of plain letters, which nobody else has", () => {
    const handles = socialPeople.map(({ handle }) => handle);
    expect(new Set(handles).size).toBe(24);
    for (const handle of handles) expect(handle).toMatch(/^[a-z]{4,15}$/);
  });

  it("are there, away, busy, gone, or don't show it", () => {
    const states = new Set(socialPeople.map(({ presence }) => presence));
    expect(states).toEqual(new Set(["online", "away", "busy", "offline", undefined]));
  });

  it("hold the texts that break a layout", () => {
    const lengths = socialPeople.map(({ about }) => about.length);
    expect(Math.min(...lengths)).toBeLessThan(20);
    expect(Math.max(...lengths)).toBeGreaterThan(100);
    // One name is in Arabic letters, with its language, and is in Latin ones in the list of before.
    const others = socialPeople.filter(({ name }) => /\p{Script=Arabic}/u.test(name));
    expect(others).toEqual([layla]);
    expect(layla).toMatchObject({ lang: "ar", nativeName: undefined, initials: "ل\u200cح" });
    expect(samplePeople.find(({ id }) => id === layla.id)?.name).toBe("Layla Haddadin");
    expect(socialPeople.filter(({ lang }) => lang)).toEqual([layla]);
  });
});

describe("socialPersonById", () => {
  it("finds one, and gives nothing for an id that is gone", () => {
    expect(socialPersonById(ada.id)).toBe(ada);
    expect(socialPersonById("nobody")).toBeUndefined();
    expect(socialPersonById(null)).toBeUndefined();
  });
});

describe("sampleGroups", () => {
  it("are six, of two people up to twelve, all of whom exist", () => {
    expect(sampleGroups).toHaveLength(6);
    expect(new Set(sampleGroups.flatMap(({ id, name }) => [id, name])).size).toBe(12);
    const sizes = sampleGroups.map(({ memberIds }) => memberIds.length);
    expect([Math.min(...sizes), Math.max(...sizes)]).toEqual([2, 12]);
    for (const { memberIds } of sampleGroups) {
      expect(new Set(memberIds).size).toBe(memberIds.length);
      for (const id of memberIds) expect(socialPersonById(id)?.id).toBe(id);
    }
  });

  it("have the reader in some and not in others", () => {
    expect(sampleGroups.filter(({ memberIds }) => memberIds.includes(ada.id))).toHaveLength(3);
  });
});

describe("sampleTimeBefore", () => {
  const zone = process.env.TZ;
  afterEach(() => {
    vi.useRealTimers();
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  it("counts back from the samples' moment", () => {
    expect(sampleTimeBefore({})).toBe(sampleNow);
    expect(sampleTimeBefore({ minutes: 5 })).toBe("2026-06-18T10:25:00Z");
    expect(sampleTimeBefore({ days: 2, hours: 11, minutes: 31 })).toBe("2026-06-15T22:59:00Z");
  });

  it("counts from a moment that it is given, in each form", () => {
    const moments = ["2026-01-01T00:30:00+01:00", 1767223800000, new Date(1767223800000)];
    for (const now of moments) {
      expect(sampleTimeBefore({ minutes: 30 }, now)).toBe("2025-12-31T23:00:00Z");
    }
    expect(() => sampleTimeBefore({ days: 1 }, "yesterday")).toThrow(RangeError);
  });

  it("gives the same text on machines with other clocks and time zones", () => {
    const texts = [
      ["America/St_Johns", "2031-03-09T07:00:00Z"],
      ["Australia/Lord_Howe", "2019-10-05T15:30:00Z"],
    ].map(([place, time]) => {
      process.env.TZ = place;
      vi.useFakeTimers({ now: new Date(time ?? "") });
      return [
        sampleTimeBefore({ days: 90, hours: 3 }),
        // Over the night in which clocks change in Europe: a day has 24 hours all the same.
        sampleTimeBefore({ days: 1 }, "2026-03-29T12:00:00Z"),
      ];
    });
    expect(texts[0]).toEqual(["2026-03-20T07:30:00Z", "2026-03-28T12:00:00Z"]);
    expect(texts[1]).toEqual(texts[0]);
  });
});

describe("SocialPersonLine", () => {
  it("shows the handle with its sign on a second line", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<SocialPersonLine ref={ref} person={ada} detail="handle" className="w-40" />);
    expect(screen.getByText("Ada Berg")).toBeInTheDocument();
    expect(screen.getByText("@adaberg")).toBeInTheDocument();
    expect(screen.queryByText(ada.team)).toBeNull();
    expect(ref.current).toHaveAttribute("data-slot", "person-line");
    expect(ref.current).toHaveClass("w-40");
  });

  it("has one line for somebody without a handle", () => {
    const { container } = render(<SocialPersonLine person={{ name: "Noor" }} detail="handle" />);
    expect(container).toHaveTextContent(/^NNoor$/);
  });

  it("takes the details of PersonLine, and has its words for somebody who is gone", () => {
    const { rerender } = render(<SocialPersonLine person={ada} detail="role" />);
    expect(screen.getByText("Project lead")).toBeInTheDocument();
    for (const detail of ["handle", "role"] as const) {
      rerender(<SocialPersonLine person={socialPersonById("gone")} detail={detail} />);
      expect(screen.getByText("Somebody who left")).toBeInTheDocument();
    }
  });

  it("says the language of the name, and of nothing else", () => {
    const { rerender } = render(<SocialPersonLine person={layla} detail="handle" />);
    expect(screen.getByText(layla.name).closest("[lang]")).toHaveAttribute("lang", "ar");
    expect(screen.getByText("@laylahaddadin").closest("[lang]")).toBeNull();
    rerender(<SocialPersonLine person={layla} showName={false} />);
    expect(screen.getByText(layla.name)).toHaveAttribute("lang", "ar");
  });

  it("is drawn by a server and has nothing for axe", async () => {
    expect(renderToStaticMarkup(<SocialPersonLine person={ada} detail="handle" />)).toContain(
      "@adaberg",
    );
    const { container } = render(<SocialPersonLine person={layla} detail="handle" />);
    await expectNoA11yViolations(container);
  });
});
