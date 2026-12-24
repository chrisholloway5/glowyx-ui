import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { NumberText, type NumberTextProps } from "./number-text.js";

/** What is seen and what a screen reader reads, with every space as a plain one. */
function write(props: Omit<NumberTextProps, "ref">) {
  const { container, unmount } = render(<NumberText locale="en-US" {...props} />);
  const root = container.querySelector("[data-slot=number-text]") as HTMLElement;
  const plain = (element: Element) => (element.textContent ?? "").replace(/\s/g, " ");
  const seen = plain(root.querySelector("[aria-hidden=true]") ?? root);
  const read = plain(root.querySelector(".sr-only") ?? root);
  unmount();
  return { seen, read };
}
const seen = (props: Omit<NumberTextProps, "ref">) => write(props).seen;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("NumberText", () => {
  it("writes a number as its language does", () => {
    expect(seen({ value: 1284000.5 })).toBe("1,284,000.5");
    expect(seen({ value: 1284000.5, locale: "de-DE" })).toBe("1.284.000,5");
    expect(seen({ value: 1284000.5, locale: "hi-IN" })).toBe("12,84,000.5");
    expect(seen({ value: 128, locale: "ar-EG" })).toBe("١٢٨");
  });

  it("shows the fallback for what is no number", () => {
    for (const value of [null, undefined, Number.NaN, "", " ", "abc", "NaN"]) {
      expect(seen({ value }), String(value)).toBe("–");
    }
    expect(seen({ value: null, fallback: "Not measured", compact: true })).toBe("Not measured");
    expect(seen({ value: 0 })).toBe("0");
    expect(seen({ value: Number.POSITIVE_INFINITY })).toBe("∞");
  });

  it("never shows a minus before a zero", () => {
    expect(seen({ value: -0 })).toBe("0");
    expect(seen({ value: "-0.00" })).toBe("0");
    expect(seen({ value: -0.001, decimals: 2 })).toBe("0.00");
    expect(seen({ value: -0.001, percent: true, signed: true })).toBe("0%");
  });

  it("writes a real minus sign, and a plus when asked", () => {
    expect(seen({ value: -5 })).toBe("−5");
    expect(seen({ value: 5, signed: true })).toBe("+5");
    expect(seen({ value: -5, signed: true })).toBe("−5");
    expect(seen({ value: 0, signed: true })).toBe("0");
  });

  it("keeps every digit of a long number", () => {
    expect(seen({ value: "12345678901234567890" })).toBe("12,345,678,901,234,567,890");
    expect(seen({ value: 12345678901234567890n })).toBe("12,345,678,901,234,567,890");
    expect(seen({ value: 1e21, format: { useGrouping: false } })).toBe("1000000000000000000000");
  });

  it("takes a fraction for a percentage", () => {
    expect(seen({ value: 0.42, percent: true })).toBe("42%");
    expect(seen({ value: 0.0425, percent: true, decimals: 1, signed: true })).toBe("+4.3%");
    expect(seen({ value: 0.42, percent: true, locale: "fr-FR" })).toBe("42 %");
  });

  it("shows as many decimals as asked for", () => {
    expect(seen({ value: 2, decimals: 2 })).toBe("2.00");
    expect(seen({ value: 2, decimals: [0, 2] })).toBe("2");
    expect(seen({ value: 2.456, decimals: [0, 2] })).toBe("2.46");
  });

  it("shortens, and reads the full number", () => {
    expect(write({ value: 1284000, compact: true })).toEqual({ seen: "1.3M", read: "1,284,000" });
    expect(seen({ value: 999950, compact: true })).toBe("1M");
    expect(seen({ value: 1284000, compact: true, decimals: 2 })).toBe("1.28M");
    // The decimals are the short number's.
    expect(write({ value: 1200000, compact: true, decimals: 1 }).read).toBe("1,200,000");
    expect(write({ value: 1284000, format: { notation: "compact" } }).read).toBe("1,284,000");
    expect(write({ value: 1284000, compact: true, unit: "kilometer" })).toEqual({
      seen: "1.3M km",
      read: "1,284,000 kilometers",
    });
  });

  it("reads a small number as it is seen, not rounded to zero", () => {
    expect(write({ value: 0.00042, compact: true })).toEqual({ seen: "0.00042", read: "0.00042" });
    expect(write({ value: 0.00042, compact: true, unit: "meter" })).toEqual({
      seen: "0.00042 m",
      read: "0.00042 meters",
    });
    expect(write({ value: 0.00042, format: { notation: "scientific" } }).read).toBe("4.2E-4");
  });

  it("writes what is seen once when a screen reader reads the same", () => {
    const { container } = render(<NumberText value={842} compact locale="en-US" />);
    expect(container.innerHTML).toBe(
      '<span data-slot="number-text" dir="auto" class="tabular-nums whitespace-nowrap">842</span>',
    );
  });

  it("reads other words, or only what is seen", () => {
    expect(write({ value: 1284000, compact: true, label: "about 1.3 million" }).read).toBe(
      "about 1.3 million",
    );
    expect(write({ value: 1284000, compact: true, label: null }).read).toBe("1.3M");
    expect(write({ value: null, label: "about 1.3 million" }).read).toBe("–");
  });

  it("gives a measure the direction of its unit, also after a sign", () => {
    for (const [locale, dir] of [
      ["he-IL", "rtl"],
      ["fa-IR", "rtl"],
      ["en-US", "auto"],
    ] as const) {
      for (const value of [12, -12]) {
        const { container, unmount } = render(
          <NumberText value={value} unit="kilometer" locale={locale} />,
        );
        expect(container.firstElementChild, `${locale} ${value}`).toHaveAttribute("dir", dir);
        unmount();
      }
    }
  });

  it("lets a fallback of several words wrap", () => {
    const { container } = render(<NumberText value={null} fallback="Not measured yet" />);
    expect(container.firstElementChild).not.toHaveClass("whitespace-nowrap");
  });

  it("writes units short and reads them in full", () => {
    expect(write({ value: 12, unit: "kilometer" })).toEqual({
      seen: "12 km",
      read: "12 kilometers",
    });
    expect(write({ value: 12, unit: "kilometer", locale: "en-GB" }).read).toBe("12 kilometres");
    expect(seen({ value: 21, unit: "celsius", locale: "de-DE" })).toBe("21 °C");
  });

  it("writes a unit that Intl doesn't know as it is", () => {
    expect(write({ value: 1240.5, unit: "kWh" })).toEqual({
      seen: "1,240.5 kWh",
      read: "1,240.5 kWh",
    });
    expect(seen({ value: 3, unit: "pcs", locale: "de-DE" })).toBe("3 pcs");
    expect(seen({ value: 1, unit: "" })).toBe("1");
  });

  it("writes bytes in the largest unit that fits", () => {
    expect(write({ value: 512, bytes: "decimal", decimals: 2 }).seen).toBe("512 bytes");
    expect(write({ value: 12_440_000, bytes: "decimal" })).toEqual({
      seen: "12.4 MB",
      read: "12.4 megabytes",
    });
    expect(seen({ value: 340_000, bytes: "decimal" })).toBe("340 kB");
    expect(seen({ value: 999_950, bytes: "decimal" })).toBe("1 MB");
    expect(seen({ value: 999_950, bytes: "decimal", decimals: 2 })).toBe("999.95 kB");
    expect(seen({ value: -1500, bytes: "decimal", locale: "fr-FR" })).toBe("−1,5 ko");
    expect(seen({ value: 5e18, bytes: "decimal" })).toBe("5,000 PB");
    expect(seen({ value: 0, bytes: "decimal" })).toBe("0 bytes");
  });

  it("names units of 1,024 bytes as they are called", () => {
    expect(seen({ value: 1024, bytes: "binary" })).toBe("1 KiB");
    expect(seen({ value: 1536 * 1024, bytes: "binary" })).toBe("1.5 MiB");
    expect(seen({ value: 1024 ** 2 - 1, bytes: "binary" })).toBe("1 MiB");
    expect(seen({ value: 1536 * 1024, bytes: "binary", locale: "fr-FR" })).toBe("1,5 Mio");
    expect(seen({ value: 1536 * 1024, bytes: "binary", locale: "ru-RU" })).toBe("1,5 MiB");
  });

  it("takes any other format, over which the short ways win", () => {
    expect(seen({ value: 12.5, format: { style: "currency", currency: "EUR" } })).toBe("€12.50");
    expect(seen({ value: 7, format: { minimumIntegerDigits: 2 } })).toBe("07");
    expect(seen({ value: 1.5, format: { minimumFractionDigits: 3 }, decimals: 1 })).toBe("1.5");
    expect(seen({ value: 1500, format: { minimumFractionDigits: 2 }, bytes: "decimal" })).toBe(
      "1.50 kB",
    );
  });

  it("hands its parts over, and reads them as one number", () => {
    const { container } = render(
      <NumberText
        value={-1234.5}
        decimals={2}
        locale="en-US"
        parts={(parts) =>
          parts.map(({ type, value }) => (type === "fraction" ? <b key={type}>{value}</b> : value))
        }
      />,
    );
    const drawn = container.querySelector("[aria-hidden=true]");
    expect(drawn?.innerHTML).toBe("−1,234.<b>50</b>");
    expect(container.querySelector(".sr-only")).toHaveTextContent("−1,234.50");
  });

  it("makes one formatter for a hundred cells", () => {
    const made = vi.spyOn(Intl, "NumberFormat");
    render(
      Array.from({ length: 100 }, (_, index) => (
        <NumberText key={String(index)} value={index} locale="en-AU" decimals={1} />
      )),
    );
    expect(made).toHaveBeenCalledTimes(1);
  });

  it("passes on attributes, a ref and another element", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <NumberText
        ref={ref}
        value={3}
        locale="en-US"
        className="whitespace-normal font-medium"
        data-testid="figure"
        render={<strong />}
      />,
    );
    const figure = screen.getByTestId("figure");
    expect(figure).toBe(ref.current);
    expect(figure.tagName).toBe("STRONG");
    expect(figure).toHaveClass("whitespace-normal", "font-medium", "tabular-nums");
    expect(figure).not.toHaveClass("whitespace-nowrap");
  });

  it("hydrates without a mismatch, and then follows the visitor's language", async () => {
    const html = renderToString(<NumberText value={1284.5} unit="meter" />);
    expect(html).toContain("1,284.5 m<");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    onTestFinished(() => container.remove());

    const Original = Intl.NumberFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(container, <NumberText value={1284.5} unit="meter" />, { onRecoverableError });
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container).toHaveTextContent("1.284,5 m1.284,5 Meter");
  });
});
