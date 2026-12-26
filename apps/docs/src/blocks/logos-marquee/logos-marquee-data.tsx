import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface MovingLogo {
  name: string;
  /** Any element with the name in it, such as an `img` with an `alt`. */
  logo: ReactNode;
  /** Makes the mark a link, to what this client says of you. */
  href?: string;
  /** An invented client. The word Sample stands beside the sentence as long as one is there. */
  sample?: boolean;
}

export const text = {
  title: "They let us move their walls",
};

export const labels = {
  /** What the button does, for a screen reader and in its tooltip. */
  stop: "Stop the moving marks",
  start: "Let the marks move again",
  /** Beside the sentence, while a client is a sample. */
  sample: "Sample",
  /** Follows the name in a mark that is a link, for a screen reader: "Osterfen, see the work". */
  leadsTo: "see the work",
};

/**
 * Five and more, and only clients who agreed to stand here. Ours don't exist, and say so with
 * `sample: true`: put a client of yours in place of the whole line.
 */
export const logos: readonly MovingLogo[] = [
  { name: "Tarnwicket", logo: <SampleLogo name="Tarnwicket" mark={14} typeface="serif" /> },
  { name: "Ardenquay", logo: <SampleLogo name="Ardenquay" mark={7} typeface="wide" /> },
  { name: "Osterfen", logo: <SampleLogo name="Osterfen" mark={1} /> },
  { name: "Saltharrow", logo: <SampleLogo name="Saltharrow" mark={11} typeface="serif" /> },
  { name: "Holmquay", logo: <SampleLogo name="Holmquay" mark={16} typeface="mono" /> },
  { name: "Wexmantle", logo: <SampleLogo name="Wexmantle" mark={6} typeface="serif" /> },
  { name: "Tolverby", logo: <SampleLogo name="Tolverby" mark={5} /> },
  { name: "Pennarrow", logo: <SampleLogo name="Pennarrow" mark={10} typeface="wide" /> },
  { name: "Pellingrove", logo: <SampleLogo name="Pellingrove" mark={2} typeface="serif" /> },
  { name: "Hobbincroft", logo: <SampleLogo name="Hobbincroft" mark={15} /> },
].map((one) => ({ ...one, sample: true }));
