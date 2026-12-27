import { useRemembered } from "glowyx-ui";
import { type Country, type CountryCode, countries, keptDays } from "@/content/shop";
import { countryOf } from "./prices";

const codes = countries.map(({ code }) => code);

/**
 * The country that somebody has said they live in: it decides the money, the tax, the ways of a parcel and its price.
 * Until the browser's answer is read it is the shop's own, and so it is without scripts.
 */
export function useCountry(): {
  country: Country;
  known: boolean;
  setCountry: (code: CountryCode) => void;
} {
  const { value, known, setValue } = useRemembered<CountryCode>("shop-country", {
    defaultValue: countries[0].code,
    days: keptDays.country,
    parse: (raw) => codes.find((code) => code === raw),
  });
  return { country: countryOf(value), known, setCountry: setValue };
}
