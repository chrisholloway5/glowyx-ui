import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { sampleNow } from "../../lib/sample-series.js";
import { PersonLine, personById, samplePeople } from "./sample-people.js";

const [ada] = samplePeople;
if (!ada) throw new Error("There is nobody");

describe("samplePeople", () => {
  it("is 24 people in five teams and three places", () => {
    expect(samplePeople).toHaveLength(24);
    const count = (key: "id" | "name" | "email" | "phone" | "team" | "place") =>
      new Set(samplePeople.map((person) => person[key])).size;
    expect([count("id"), count("name"), count("email"), count("phone")]).toEqual([24, 24, 24, 24]);
    expect([count("team"), count("place")]).toEqual([5, 3]);
  });

  it("writes to nobody and calls nobody", () => {
    for (const { email, phone } of samplePeople) {
      expect(email).toMatch(/^[a-z]+(\.[a-z-]+)?@example\.com$/);
      expect(phone).toMatch(/^(\+44 113 496 0\d{3}|\+1 416 555 01\d\d|\+61 3 7010 0\d{3})$/);
    }
  });

  it("holds the names that break a layout", () => {
    const names = samplePeople.map(({ name }) => name);
    expect(Math.max(...names.map((name) => name.length))).toBe(34);
    expect(names.some((name) => !name.includes(" "))).toBe(true);
    expect(names.some((name) => /[^\u0020-\u007e]/.test(name))).toBe(true);
    const native = samplePeople.filter(({ nativeName }) => nativeName);
    expect(native.map(({ nativeLang }) => nativeLang)).toEqual(["ar", "ja"]);
  });

  it("has whole letters, real zones and days before the samples' now", () => {
    expect(personById("linh-dang")?.initials).toBe("LĐ");
    for (const person of samplePeople) {
      expect(person.initials).toMatch(/^\p{L}{1,2}$/u);
      expect(isPlainDate(person.startedOn) && person.startedOn < sampleNow).toBe(true);
      expect(() => new Intl.DateTimeFormat("en", { timeZone: person.timeZone })).not.toThrow();
    }
  });
});

describe("personById", () => {
  it("finds one, and gives nothing for an id that is gone", () => {
    expect(personById(ada.id)).toBe(ada);
    expect(personById("nobody")).toBeUndefined();
    expect(personById(null)).toBeUndefined();
  });
});

describe("PersonLine", () => {
  it("shows the name once, with the initials hidden beside it", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<PersonLine ref={ref} person={ada} className="w-32" data-testid="line" />);
    const line = screen.getByTestId("line");
    expect(ref.current).toBe(line);
    expect(line).toHaveClass("w-32");
    expect(line).toHaveTextContent("ABAda Berg");
    expect(screen.getByText("AB").closest("[aria-hidden=true]")).not.toBeNull();
  });

  it.each(["role", "team", "email"] as const)("adds the %s on a second line", (detail) => {
    render(<PersonLine person={ada} detail={detail} />);
    expect(screen.getByText(ada[detail])).toBeInTheDocument();
  });

  it("has a name to read for somebody who is missing", () => {
    const { rerender } = render(<PersonLine person={personById("gone")} detail="role" />);
    expect(screen.getByText("Somebody who left")).toBeInTheDocument();
    expect(document.querySelector("[data-slot=avatar-person]")).toBeInTheDocument();
    rerender(<PersonLine person={null} missingLabel="Jemand, der gegangen ist" />);
    expect(screen.getByText("Jemand, der gegangen ist")).toBeInTheDocument();
  });

  it("keeps the name for screen readers when only the avatar is seen", () => {
    render(<PersonLine person={ada} detail="role" showName={false} />);
    expect(screen.getByText("Ada Berg")).toHaveClass("sr-only");
    expect(screen.queryByText(ada.role)).toBeNull();
  });

  it("writes a name in its own script with its language", () => {
    render(<PersonLine person={personById("layla-haddadin")} withNativeName />);
    expect(screen.getByText("ليلى حدادين")).toHaveAttribute("lang", "ar");
  });

  it("takes a person of an app, who has only a name", () => {
    render(<PersonLine person={{ name: "Noor" }} detail="role" />);
    expect(screen.getByText("N")).toBeInTheDocument();
    expect(screen.getByText("Noor")).toBeInTheDocument();
  });

  it("is drawn by a server and has nothing for axe", async () => {
    expect(renderToStaticMarkup(<PersonLine person={ada} detail="email" />)).toContain("Ada Berg");
    const { container } = render(<PersonLine person={ada} detail="team" />);
    await expectNoA11yViolations(container);
  });
});
