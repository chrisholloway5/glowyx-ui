import { act, render, renderHook, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import type { MoneyAmount } from "../lib/money.js";
import { MoneyProvider, type MoneySettings, useMoney } from "./use-money.js";

function Price({ amount, ...settings }: MoneySettings & { amount: MoneyAmount }) {
  return <p>{useMoney(settings, "Price").format(amount)}</p>;
}

function Tax() {
  return <p>{String(useMoney().tax)}</p>;
}

const prices = () => screen.getAllByText(/\d/).map((price) => price.textContent);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("MoneyProvider", () => {
  it("speaks for every price inside, an inner one and a prop before it", () => {
    const { container } = render(
      <MoneyProvider currency="EUR" locale="de-DE" trimZeros>
        <Price amount={20} />
        <Price amount={20} currency="USD" trimZeros={false} />
        <MoneyProvider currency="CHF">
          <Price amount="20.50" />
        </MoneyProvider>
      </MoneyProvider>,
    );
    expect(prices()).toEqual(["20\u00a0€", "20,00\u00a0$", "20,50\u00a0CHF"]);
    expect(container.children).toHaveLength(3);
  });

  it("hands on the tax, which an inner one can take back", () => {
    render(
      <MoneyProvider tax="included">
        <Tax />
        <MoneyProvider currency="EUR">
          <Tax />
        </MoneyProvider>
        <MoneyProvider tax={null}>
          <Tax />
        </MoneyProvider>
      </MoneyProvider>,
    );
    const taxes = screen.getAllByText(/included|null/).map(({ textContent }) => textContent);
    expect(taxes).toEqual(["included", "included", "null"]);
  });

  it("hydrates without a mismatch when no locale is given", async () => {
    const page = (
      <MoneyProvider currency="SEK">
        <Price amount="1234.5" />
      </MoneyProvider>
    );
    const html = renderToString(page);
    expect(html).toContain("1,234.50");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    onTestFinished(() => container.remove());

    const Original = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser might.
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(container, page, { onRecoverableError });
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container).toHaveTextContent("1.234,50");
  });
});

describe("useMoney", () => {
  it("writes a range, and one price for two equal ends", () => {
    const { result } = renderHook(() => useMoney({ currency: "EUR", locale: "en-US" }));
    expect(result.current.formatRange(20, 35)).toMatch(/^€20\.00\s–\s€35\.00$/);
    expect(result.current.formatRange(20, "20.00")).toBe("€20.00");
    expect(result.current.format(5, { signDisplay: "always", currency: "USD" })).toBe("+$5.00");
  });

  it("names the component in development when no currency is known", () => {
    const { result } = renderHook(() => useMoney({ locale: "en-US" }, "Price"));
    expect(() => result.current.format(5)).toThrow(/^Price: no currency is known/);
    vi.stubEnv("NODE_ENV", "production");
    expect(result.current.format("1234.5")).toBe("1,234.5");
    expect(result.current.format(Number.NaN)).toBe("");
    expect(result.current.format("")).toBe("");
    expect(result.current.formatRange(20, 35)).toBe("20 – 35");
    expect(result.current.formatRange(20, "20.00")).toBe("20");
    expect(result.current.formatRange(20, "")).toBe("");
  });

  it("makes one formatter for sixty prices with the same settings", () => {
    const made = vi.spyOn(Intl, "NumberFormat");
    render(
      <MoneyProvider currency="DKK" locale="da-DK">
        {Array.from({ length: 60 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes.
          <Price key={index} amount={index} />
        ))}
      </MoneyProvider>,
    );
    expect(prices()).toHaveLength(60);
    expect(made).toHaveBeenCalledTimes(1);
  });
});
