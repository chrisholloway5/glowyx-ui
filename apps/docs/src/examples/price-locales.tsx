import { Price } from "glowyx-ui";

const places = [
  { place: "Ireland", locale: "en-IE", currency: "EUR" },
  { place: "Germany", locale: "de-DE", currency: "EUR" },
  { place: "United States", locale: "en-US", currency: "USD" },
  { place: "Japan", locale: "ja-JP", currency: "JPY" },
  { place: "India", locale: "hi-IN", currency: "INR" },
  { place: "Kuwait", locale: "ar-KW", currency: "KWD" },
  { place: "Switzerland", locale: "de-CH", currency: "CHF" },
];

export default function PriceLocales() {
  return (
    <dl className="w-full max-w-xs divide-y divide-border text-sm">
      {places.map(({ place, locale, currency }) => (
        <div key={place} className="flex justify-between gap-4 py-2">
          <dt>{place}</dt>
          <dd>
            <Price value="124500.5" size="sm" locale={locale} currency={currency} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
