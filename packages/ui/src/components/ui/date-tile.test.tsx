import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateTile, type DateTileProps } from "./date-tile.js";

const slot = (name: string) =>
  document.querySelector(`[data-slot=date-tile${name && `-${name}`}]`) as HTMLElement;
const text = (name: string) => slot(name)?.textContent;

function draw(props: DateTileProps) {
  return render(<DateTile locale="en-GB" {...props} />);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("writes the month over the day, and reads it as one whole date", async () => {
  const { container } = draw({ value: "2026-12-24" });
  expect(text("head")).toBe("Dec");
  expect(text("day")).toBe("24");
  expect(slot("face")).toHaveAttribute("aria-hidden", "true");
  // Intl has put a comma behind the weekday since CLDR 44, and not before.
  expect(slot("label").innerHTML).toMatch(
    /^<time datetime="2026-12-24">Thursday,? 24 December 2026<\/time>$/,
  );
  await expectNoA11yViolations(container);
});

it("never moves a plain date, and puts a moment on the day of its zone", () => {
  const at = "2026-12-25T03:30:00Z";
  const { rerender } = render(
    <DateTile locale="en-GB" value="2026-12-24" timeZone="Pacific/Kiritimati" />,
  );
  expect(text("day")).toBe("24");
  rerender(<DateTile locale="en-GB" value="2026-12-24" timeZone="Pacific/Pago_Pago" />);
  expect(text("day")).toBe("24");
  rerender(<DateTile locale="en-GB" value={at} timeZone="America/New_York" />);
  expect(text("day")).toBe("24");
  rerender(<DateTile locale="en-GB" value={Date.parse(at)} timeZone="Europe/Berlin" />);
  expect(text("day")).toBe("25");
});

it("draws nothing for a moment without a zone and for what is no day, and says why", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { container, rerender } = draw({ value: "2026-12-25T03:30:00Z" });
  expect(container).toBeEmptyDOMElement();
  expect(warn).toHaveBeenLastCalledWith(expect.stringMatching(/needs a timeZone/));
  // Not what a zone would mend.
  rerender(<DateTile value="2026-02-30" />);
  expect(warn).toHaveBeenLastCalledWith(expect.stringMatching(/2026-02-30 is no day/));
  rerender(<DateTile value="2026-02-30" timeZone="UTC" />);
  expect(container).toBeEmptyDOMElement();
  expect(warn).toHaveBeenLastCalledWith(expect.stringMatching(/2026-02-30/));
});

it("writes a range within a month and over two", () => {
  const show = ["month", "day", "weekday", "year"] as const;
  const { rerender } = draw({ value: "2026-12-24", end: "2026-12-26", show });
  expect([text("head"), text("day"), text("weekday"), text("year")]).toEqual([
    "Dec",
    "24–26",
    "Thu – Sat",
    "2026",
  ]);
  expect(text("label")).toMatch(/^Thursday,? 24.*Saturday,? 26 December 2026$/);
  expect(slot("label").querySelector("time")).toBeNull();
  rerender(<DateTile locale="en-GB" value="2026-12-29" end="2027-01-03" show={show} />);
  expect([text("head"), text("day"), text("year")]).toEqual(["Dec – Jan", "29 – 3", "2026 – 2027"]);
  // The two ends the wrong way round, and a last day that is the first.
  rerender(<DateTile locale="en-GB" value="2026-12-26" end="2026-12-24" />);
  expect(text("day")).toBe("24–26");
  rerender(<DateTile locale="en-GB" value="2026-12-24" end="2026-12-24" />);
  expect(text("day")).toBe("24");
});

it("takes the words, the digits and the sign for a day from the language", () => {
  const { rerender } = render(<DateTile value="2026-02-04" locale="de-DE" />);
  expect(text("head")).toMatch(/^Feb/);
  rerender(<DateTile value="2026-12-04" locale="cs-CZ" />);
  expect(text("day")).toBe("4");
  rerender(<DateTile value="2026-12-24" end="2026-12-26" locale="ja-JP" />);
  expect([text("head"), text("day"), text("sign")]).toEqual(["12月", "24–26日", "日"]);
  rerender(<DateTile value="2026-12-24" locale="ar-EG" />);
  expect(text("day")).toBe("٢٤");
  expect(slot("face")).toHaveAttribute("dir", "rtl");
});

it("puts the weekday on top when the month isn't there", () => {
  draw({ value: "2026-12-24", show: ["day", "weekday"] });
  expect(text("head")).toBe("Thu");
  expect(slot("weekday")).toBeNull();
});

it("leaves this year out with auto, in a line that stays, also on a server", () => {
  vi.useFakeTimers({ now: new Date("2026-06-01T12:00:00Z"), toFake: ["Date"] });
  const show = ["month", "day", "year"] as const;
  const { rerender } = draw({ value: "2026-12-24", show, year: "auto" });
  expect(text("year")).toBe("\u00a0");
  rerender(<DateTile locale="en-GB" value="2027-01-02" show={show} year="auto" />);
  expect(text("year")).toBe("2027");
  const onServer = (now?: string) =>
    renderToString(
      <DateTile locale="en-GB" value="2027-01-02" show={show} year="auto" now={now} />,
    );
  expect(onServer()).not.toMatch(/tabular-nums[^>]*>2027/);
  expect(onServer("2026-06-01T12:00:00Z")).toMatch(/>2027</);
});

it("says that the day isn't known yet", () => {
  const { container } = draw({ value: null });
  expect(container).toHaveTextContent(/^TBA$/);
  expect(slot("")).toHaveAttribute("data-empty");
});

it("is passed over beside words that say the date", () => {
  draw({ value: "2026-12-24", decorative: true });
  expect(slot("")).toHaveAttribute("aria-hidden", "true");
  expect(slot("label")).toBeNull();
});

it("becomes a link that is named by its date, and hands on ref and className", () => {
  const ref = createRef<HTMLElement>();
  render(
    <DateTile
      ref={ref}
      locale="en-GB"
      value="2026-12-24"
      className="min-w-24"
      render={<a href="#carols" />}
    />,
  );
  const link = screen.getByRole("link", { name: /^Thursday,? 24 December 2026$/ });
  expect(ref.current).toBe(link);
  expect(link).toHaveClass("min-w-24");
  expect(link).not.toHaveClass("min-w-14");
});
