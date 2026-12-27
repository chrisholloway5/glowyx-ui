import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";
import { isSample } from "@/content/office";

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
  title: "They go up and down on our work every day",
};

export const labels = {
  /** What the button does, for a screen reader and in its tooltip. */
  stop: "Stop the moving marks",
  start: "Let the marks move again",
  /** Beside the sentence, while a client is a sample. */
  sample: "Sample",
  /** Follows the name in a mark that is a link, for a screen reader: "Dunreeny Tower, see the work". */
  leadsTo: "see the work",
};

/**
 * Five and more, and only customers who agreed to stand here. Ours don't exist, and the word Sample says so for as
 * long as `isSample` in content/office.ts is true: put a customer of yours in place of the whole line.
 */
export const logos: readonly MovingLogo[] = [
  { name: "Moyhallow Library", logo: <SampleLogo name="Moyhallow" mark={14} typeface="serif" /> },
  { name: "Scoil na Leacan", logo: <SampleLogo name="Scoil na Leacan" mark={7} /> },
  { name: "Foxrush Laundry", logo: <SampleLogo name="Foxrush" mark={1} typeface="wide" /> },
  { name: "Dunreeny Tower", logo: <SampleLogo name="Dunreeny" mark={11} typeface="mono" /> },
  { name: "Quillane Rope", logo: <SampleLogo name="Quillane" mark={16} typeface="serif" /> },
  { name: "Hollin Row Theatre", logo: <SampleLogo name="Hollin Row" mark={6} typeface="wide" /> },
  { name: "Ardlacken Harbour", logo: <SampleLogo name="Ardlacken Harbour" mark={5} /> },
  { name: "Tarn & Tully", logo: <SampleLogo name="Tarn & Tully" mark={10} typeface="serif" /> },
].map((one) => ({ ...one, sample: isSample }));
