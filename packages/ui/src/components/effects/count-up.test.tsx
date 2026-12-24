import { act, fireEvent, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection } from "../../../test/observers.js";
import { CountUp } from "./count-up.js";

testEffectContract({
  slug: "count-up",
  render: (props) => <CountUp value={12480} {...props} />,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-count-up]") as HTMLElement;
/** The copy people see. */
const visible = () => root().querySelector<HTMLElement>("[aria-hidden]") as HTMLElement;
/** The copy screen readers read. */
const spoken = () => root().querySelector<HTMLElement>(".sr-only") as HTMLElement;
/** One of its custom properties, on the root or on a cell. */
const read = (el: HTMLElement, name: string) =>
  el.style.getPropertyValue(`--glowyx-count-up-${name}`);
const cells = () => [...root().querySelectorAll<HTMLElement>("[data-count-up-cell]")];
const rowsOf = (cell: HTMLElement) =>
  (cell.querySelector<HTMLElement>("[data-count-up-reel]")?.dataset.reel ?? "").split("\n");
/** The number that a row shows. A place that never changes has no reel, but counts here too. */
const shows = (row: number) => {
  const places = [...(visible().querySelector("[dir=ltr]")?.children ?? [])] as HTMLElement[];
  const glyphs = places.map((place) =>
    place.matches("[data-count-up-cell]") && row <= Number(read(place, "settle"))
      ? rowsOf(place)[row] || "0"
      : place.firstChild?.textContent,
  );
  return Number(glyphs.join("").replace(/\D/g, ""));
};
const see = (inView: boolean) => act(() => triggerIntersection(root(), inView));
/** Ends the cooling of the digit that settles last. */
const finish = () => {
  const settles = cells().map((cell) => Number(read(cell, "settle")));
  const last = cells()[settles.indexOf(Math.max(...settles))] as HTMLElement;
  fireEvent.animationEnd(last, { animationName: "glowyx-count-up-ink" });
};

// Without a running animation, a reveal is done as soon as it is mounted.
beforeEach(() => setAnimations([{ animationName: "any" }]));

type Case = [value: number, locale: string, format?: Intl.NumberFormatOptions];
const usd = { style: "currency", currency: "USD" } as const;
const cases: Case[] = [
  [0, "en-US"],
  [7, "en-US"],
  [12480, "en-US"],
  [-42, "en-US"],
  [0.384, "en-US", { style: "percent", maximumFractionDigits: 1 }],
  [12480.5, "en-US", usd],
  [12480.5, "de-DE", usd],
  [12480.5, "ar-EG", usd],
  [12480.5, "hi-IN", usd],
  [12400, "en-US", { notation: "compact" }],
  [5, "en-US", { minimumIntegerDigits: 3 }],
];

describe("CountUp", () => {
  it.each(cases)("ends on exactly what Intl writes: %s in %s, %j", (value, locale, format) => {
    render(<CountUp value={value} locale={locale} format={format} />);
    const written = new Intl.NumberFormat(locale, format).format(value);
    expect(visible().textContent).toBe(written);
    expect(spoken().textContent).toBe(written);
  });

  it.each([
    ...cases.map(([value, locale, format]) => ({ value, locale, format, from: 0 })),
    { value: 5, from: 500, locale: "en-US", format: { minimumIntegerDigits: 3 } },
  ])("ends each place on its own glyph: $value from $from in $locale", (props) => {
    render(<CountUp {...props} />);
    for (const cell of cells()) {
      expect(rowsOf(cell).filter(Boolean).at(-1)).toBe(cell.firstChild?.textContent);
    }
  });

  it("keeps the zeros that the format puts in front while it counts down", () => {
    render(<CountUp value={5} from={500} locale="en-US" format={{ minimumIntegerDigits: 3 }} />);
    expect(visible().textContent).toBe("005");
    expect(shows(0)).toBe(500);
    expect(cells().map((cell) => cell.dataset.unlit)).toEqual([undefined, undefined, undefined]);
  });

  it("starts slowly, runs, and slows into the end", () => {
    render(<CountUp value={12480} locale="en-US" />);
    expect(read(root(), "rows")).toBe("46");
    expect([0, 4, 10, 25, 40, 45].map(shows)).toEqual([0, 0, 785, 7471, 12330, 12480]);
  });

  it("lights up a place when the count gets there", () => {
    render(<CountUp value={12480} locale="en-US" />);
    expect(cells().map((cell) => read(cell, "blank"))).toEqual(["31", "11", "11", "7", "5", "0"]);
    expect(cells().map((cell) => cell.dataset.unlit)).toEqual(["0", "0", ",", "0", "0", undefined]);
  });

  it("cools the comma with the digit after it", () => {
    const { rerender } = render(<CountUp value={12480} locale="en-US" />);
    expect(cells().map((cell) => cell.firstChild?.textContent)).toEqual([..."12,480"]);
    expect(read(cells()[2] as HTMLElement, "settle")).toBe("41");
    expect(read(cells()[3] as HTMLElement, "settle")).toBe("41");
    rerender(<CountUp key="other" from={12480} value={12490} locale="en-US" />);
    expect(cells().map((cell) => cell.firstChild?.textContent)).toEqual(["9", "0"]);
  });

  it.each([
    { value: 0 },
    { value: Number.NaN },
    { value: Number.POSITIVE_INFINITY },
    { value: 1.5e21 },
    { value: 5, from: 5 },
  ])("counts nothing where there is nothing to count: %j", (props) => {
    render(<CountUp locale="en-US" {...props} />);
    expect(cells()).toHaveLength(0);
    expect(visible().textContent).toBe(new Intl.NumberFormat("en-US").format(props.value));
  });

  it("starts where the props let it", () => {
    const first = (props: Parameters<typeof CountUp>[0]) => {
      const { unmount } = render(<CountUp locale="en-US" {...props} />);
      const found = [shows(0), cells().length];
      unmount();
      return found;
    };
    expect(first({ value: 5, from: 100 })).toEqual([9, 1]);
    expect(first({ value: -42 })).toEqual([0, 2]);
    expect(first({ value: 5, from: -3 })).toEqual([0, 1]);
    expect(first({ value: 5, from: Number.NaN })).toEqual([0, 1]);
    expect(first({ value: 12400, format: { notation: "compact" } })).toEqual([0, 2]);
  });

  it("takes a duration that makes no sense for none", () => {
    const { rerender } = render(<CountUp value={12480} duration={0} />);
    expect(read(root(), "rows")).toBe("5");
    rerender(<CountUp value={12480} duration={Number.NaN} />);
    expect(read(root(), "rows")).toBe("5");
    rerender(<CountUp value={12480} delay={-1} />);
    expect(read(root(), "delay")).toBe("0s");
  });

  it("shines in the theme's cobalt, or in the colour it is given", () => {
    const { rerender } = render(<CountUp value={12480} />);
    expect(read(root(), "color")).toMatch(/^color-mix\(in oklab, var\(--glow-1, .+\) 90%, /);
    rerender(<CountUp value={12480} color="teal" />);
    expect(read(root(), "color")).toBe("teal");
  });

  it("counts on from the last value", () => {
    const { rerender } = render(<CountUp value={9000} locale="en-US" />);
    finish();
    setAnimations([]);
    rerender(<CountUp value={9500} locale="en-US" />);
    expect(shows(0)).toBe(9000);
    expect(shows(45)).toBe(9500);
    expect(read(root(), "rows")).toBe("46");
  });

  it.each([
    { delay: 0, currentTime: 830 },
    { delay: 1, currentTime: 1830 },
  ])("counts on from the number on screen, after a delay of $delay s", ({ delay, currentTime }) => {
    setAnimations([{ animationName: "glowyx-count-up-reel", currentTime }]);
    const { rerender } = render(<CountUp value={9000} delay={delay} locale="en-US" />);
    expect(shows(25)).toBe(5388);
    rerender(<CountUp value={9500} delay={delay} locale="en-US" />);
    expect(shows(0)).toBe(5388);
    expect(read(root(), "rows")).toBe("42");
    expect(read(root(), "delay")).toBe("0s");
  });

  it("keeps its start and its delay when it hadn't begun", () => {
    setAnimations([{ animationName: "glowyx-count-up-reel", currentTime: 400 }]);
    const { rerender } = render(<CountUp value={9000} from={100} delay={1} locale="en-US" />);
    rerender(<CountUp value={9500} from={100} delay={1} locale="en-US" />);
    expect(shows(0)).toBe(100);
    expect(read(root(), "delay")).toBe("1s");
    expect(read(root(), "rows")).toBe("46");
  });

  it("counts from the start when nobody has seen it", () => {
    const { rerender } = render(<CountUp value={9000} from={1000} locale="en-US" />);
    see(false);
    rerender(<CountUp value={9500} from={1000} locale="en-US" />);
    expect(root()).toHaveAttribute("data-reveal", "armed");
    expect(visible().textContent).toBe("9,500");
    expect(shows(0)).toBe(1000);
  });

  it("counts from the start again with replay", () => {
    const { rerender } = render(<CountUp value={9000} from={10} replay locale="en-US" />);
    see(true);
    finish();
    setAnimations([]);
    rerender(<CountUp value={9500} from={10} replay locale="en-US" />);
    expect(shows(0)).toBe(9000);
    finish();
    expect(root()).toHaveAttribute("data-reveal", "done");
    see(false);
    expect(root()).toHaveAttribute("data-reveal", "armed");
    expect(shows(0)).toBe(10);
  });

  it("is done when the last digit has cooled", () => {
    render(<CountUp value={12480} locale="en-US" />);
    const [first, , , , eight, zero] = cells() as [HTMLElement, ...HTMLElement[]];
    expect(read(eight as HTMLElement, "settle")).toBe("45");
    expect(read(zero as HTMLElement, "settle")).toBe("45");
    const end = (cell: Element | undefined, animationName: string) =>
      fireEvent.animationEnd(cell as Element, { animationName });
    end(first, "glowyx-count-up-ink");
    end(zero, "glowyx-count-up-ink");
    end(eight, "glowyx-count-up-reel");
    expect(root()).not.toHaveAttribute("data-reveal");
    end(eight, "glowyx-count-up-ink");
    expect(root()).toHaveAttribute("data-reveal", "done");
  });

  it("goes on when only the object of format is new", () => {
    const { rerender } = render(<CountUp value={0.5} format={{ style: "percent" }} />);
    const [before, reel] = [visible(), cells()[0]?.innerHTML];
    rerender(<CountUp value={0.5} format={{ style: "percent" }} />);
    expect(visible()).toBe(before);
    expect(cells()[0]?.innerHTML).toBe(reel);
  });

  it("keeps each digit when the language changes", () => {
    const { rerender } = render(<CountUp value={12480.5} format={usd} locale="en-US" />);
    const digits = () => cells().filter((cell) => /\d/.test(cell.firstChild?.textContent ?? ""));
    const before = digits();
    expect(before).toHaveLength(7);
    rerender(<CountUp value={12480.5} format={usd} locale="de-DE" />);
    expect(visible().textContent).toMatch(/^12\.480,50\s\$$/);
    expect(digits()).toHaveLength(7);
    digits().forEach((digit, i) => {
      expect(digit).toBe(before[i]);
    });
  });

  // 148,000 is 1,48,000 in India. A digit that is taken out and put back begins its count again.
  it.each(["de-DE", "en-IN", "hi-IN"])(
    "moves no digit when the language changes to %s",
    (locale) => {
      const { rerender } = render(<CountUp value={148000} locale="en-US" />);
      const observer = new MutationObserver(() => {});
      observer.observe(visible().querySelector("[dir=ltr]") as HTMLElement, { childList: true });
      rerender(<CountUp value={148000} locale={locale} />);
      expect(visible().textContent).toBe(new Intl.NumberFormat(locale).format(148000));
      const moved = observer.takeRecords().flatMap(({ removedNodes }) => [...removedNodes]);
      expect(moved.map((node) => node.firstChild?.textContent)).toEqual([]);
    },
  );

  it("puts a place that only the new language has on the clock of the others", () => {
    const { rerender } = render(<CountUp value={148000} locale="en-US" />);
    const animations = [
      { animationName: "pulse", startTime: 5 },
      { animationName: "glowyx-count-up-reel", startTime: 100 },
      { animationName: "glowyx-count-up-ink", startTime: 100 },
      { animationName: "glowyx-count-up-reel", startTime: null },
      { animationName: "glowyx-count-up-ink", startTime: null },
    ];
    setAnimations(animations);
    rerender(<CountUp value={148000} locale="en-IN" />);
    expect(animations.map(({ startTime }) => startTime)).toEqual([5, 100, 100, 100, 100]);
    expect(root()).not.toHaveAttribute("data-reveal");
  });

  it("is done when the count had ended before the page hydrated", () => {
    // Its reels hold their last row, so they are still there.
    setAnimations([{ animationName: "glowyx-count-up-reel", startTime: 100 }]);
    render(<CountUp value={148000} locale="en-US" />);
    expect(root()).toHaveAttribute("data-reveal", "done");
  });

  it("writes en-US on the server", () => {
    expect(renderToString(<CountUp value={1234.5} />)).toMatch(/sr-only[^>]*>1,234\.5</);
  });

  it("leaves right to left to the language", () => {
    const { rerender } = render(<CountUp value={-12480.5} format={usd} locale="ar-EG" />);
    expect(visible()).not.toHaveAttribute("dir");
    expect(visible().querySelector("span")).toHaveAttribute("dir", "ltr");
    rerender(<CountUp value={-12480.5} format={usd} locale="de-DE" />);
    expect(visible()).toHaveAttribute("dir", "ltr");
    expect(visible().querySelector("span")).toHaveAttribute("dir", "ltr");
  });

  it("says the new number at once, and announces nothing", () => {
    setAnimations([{ animationName: "glowyx-count-up-reel", currentTime: 830 }]);
    const { rerender } = render(<CountUp value={9000} locale="en-US" />);
    rerender(<CountUp value={9500} locale="en-US" />);
    expect(spoken().textContent).toBe("9,500");
    expect(root().parentElement?.querySelector("[aria-live],[role]")).toBeNull();
  });
});
