"use client";

import { createContext, createElement, type ReactNode, useContext, useMemo } from "react";
import {
  type FormatMoneyOptions,
  formatMoney,
  formatMoneyRange,
  type MoneyAmount,
} from "../lib/money.js";
import { useFormatLocale } from "./use-format-locale.js";

export interface MoneySettings {
  /** An ISO 4217 code such as "EUR": the currency the amounts are in. Nothing is converted. */
  currency?: string | undefined;
  /**
   * The language prices are written in. Without it the server and the first paint write American
   * English, and the visitor's own follows: a price that changes its commas looks like a new price.
   */
  locale?: Intl.LocalesArgument | undefined;
  /** Whether tax is in the prices, for the pieces that say so. `null` takes back an outer provider's. */
  tax?: "included" | "excluded" | null | undefined;
  /** Writes "€20" for 20.00, and still "€19.50". Default `false`. */
  trimZeros?: boolean | undefined;
}

export interface MoneyProviderProps extends MoneySettings {
  children?: ReactNode | undefined;
}

export interface UseMoneyReturn {
  currency: string | undefined;
  /** What to hand to `Intl`: "en-US" until hydration ends when no locale is given. */
  locale: Intl.LocalesArgument;
  tax: "included" | "excluded" | null;
  /** Writes an amount: "€19.99". "" when it isn't one. */
  format: (amount: MoneyAmount, options?: Partial<FormatMoneyOptions>) => string;
  /** Writes "€20.00 – €35.00", or one price when both ends look the same. */
  formatRange: (
    low: MoneyAmount,
    high: MoneyAmount,
    options?: Partial<FormatMoneyOptions>,
  ) => string;
}

const MoneyContext = createContext<MoneySettings>({});

/** `inner` over `outer`, where undefined says nothing. */
function merge(outer: MoneySettings, inner: MoneySettings): MoneySettings {
  return {
    currency: inner.currency ?? outer.currency,
    locale: inner.locale ?? outer.locale,
    tax: inner.tax === undefined ? outer.tax : inner.tax,
    trimZeros: inner.trimZeros ?? outer.trimZeros,
  };
}

/** Sets the currency, the language and the tax for every price inside. It draws no element. */
export function MoneyProvider({ children, currency, locale, tax, trimZeros }: MoneyProviderProps) {
  const outer = useContext(MoneyContext);
  const settings = useMemo(
    () => merge(outer, { currency, locale, tax, trimZeros }),
    [outer, currency, locale, tax, trimZeros],
  );
  return createElement(MoneyContext.Provider, { value: settings }, children);
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/**
 * The settings of the nearest MoneyProvider, with `overrides` before them, and functions that write
 * prices by them. `component` names the piece that asks, for the message when no currency is known.
 */
export function useMoney(overrides: MoneySettings = {}, component = "useMoney"): UseMoneyReturn {
  const settings = merge(useContext(MoneyContext), overrides);
  const { currency, trimZeros, tax = null } = settings;
  const locale = useFormatLocale(settings.locale);
  return useMemo(() => {
    function complete(options: Partial<FormatMoneyOptions> | undefined): FormatMoneyOptions {
      const known = options?.currency ?? currency;
      if (known === undefined && inDevelopment()) {
        throw new Error(
          `${component}: no currency is known. Pass one, or put a <MoneyProvider currency="EUR"> around it. The language of a visitor doesn't tell it.`,
        );
      }
      return {
        ...options,
        currency: known ?? "",
        locale: options?.locale ?? locale,
        trimZeros: options?.trimZeros ?? trimZeros,
      };
    }
    // A shop that is open shows a number rather than nothing.
    function plain(amount: MoneyAmount, { locale }: FormatMoneyOptions): string {
      // Number("") and Number(null) are 0, and a price that is missing isn't free.
      const number = Number(String(amount).trim() || Number.NaN);
      return Number.isFinite(number) ? new Intl.NumberFormat(locale).format(number) : "";
    }
    return {
      currency,
      locale,
      tax,
      format(amount, options) {
        const all = complete(options);
        return all.currency ? formatMoney(amount, all) : plain(amount, all);
      },
      formatRange(low, high, options) {
        const all = complete(options);
        if (all.currency) return formatMoneyRange(low, high, all);
        const [from, to] = [plain(low, all), plain(high, all)];
        return !from || !to ? "" : from === to ? from : `${from} – ${to}`;
      },
    };
  }, [currency, locale, tax, trimZeros, component]);
}
