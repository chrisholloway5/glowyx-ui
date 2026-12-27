import { countryName, type PlaceFacts } from "glowyx-ui";

/** A number as people write it, as a link: "+44 (0)1632 960 172 ext. 5" calls +441632960172, and then 5. */
export function callHref(phone: string): string {
  const [number = "", extension] = phone.split(/\s*(?:ext(?:ension)?\.?|x|#)\s*(?=\d+\s*$)/i);
  const digits = number.replace("(0)", "").replace(/[^+\d]/g, "");
  return `tel:${digits}${extension ? `;ext=${extension.trim()}` : ""}`;
}

/**
 * The way to a place: Google Maps in the browser, or its app. It is asked for nothing before somebody presses, and
 * hears of no starting point. Without an address there is no way.
 */
export function wayTo({ address, latitude, longitude }: PlaceFacts): string | undefined {
  if (!address) return undefined;
  const { lines, city, region, postcode, country } = address;
  const text = [
    ...lines,
    [postcode, city].filter(Boolean).join(" "),
    region,
    // In full: "CA" is California to a map.
    countryName(country, "en"),
  ]
    .filter(Boolean)
    .join(", ");
  const target =
    latitude === undefined || longitude === undefined ? text : `${latitude},${longitude}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`;
}
