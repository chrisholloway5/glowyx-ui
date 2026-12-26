import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface CustomerLogo {
  name: string;
  /** Any element with the name in it, such as an `img` with an `alt`. */
  logo: ReactNode;
  /** Makes the mark a link, to what this customer says of you. */
  href?: string;
}

export const text = {
  title: "Houses that plan their evenings with us",
};

export const labels = {
  /** Follows the name in a mark that is a link, for a screen reader: "Osterfen, read their story". */
  leadsTo: "read their story",
};

/** Three to eight, and only customers who agreed to stand here. A long name beside a short one: two fit on a phone. */
export const logos: readonly CustomerLogo[] = [
  { name: "Osterfen", logo: <SampleLogo name="Osterfen" mark={1} /> },
  { name: "Pellingrove", logo: <SampleLogo name="Pellingrove" mark={2} typeface="serif" /> },
  { name: "Kelpworth", logo: <SampleLogo name="Kelpworth" mark={3} typeface="wide" /> },
  { name: "Tolverby", logo: <SampleLogo name="Tolverby" mark={5} /> },
  { name: "Tarnwicket", logo: <SampleLogo name="Tarnwicket" mark={14} typeface="serif" /> },
  { name: "Holmquay", logo: <SampleLogo name="Holmquay" mark={16} typeface="mono" /> },
];
