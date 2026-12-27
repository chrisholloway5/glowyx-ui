import type { labels, samplePage } from "./settings-shell-data";

interface SamplePageProps {
  page: typeof samplePage;
  labels: (typeof labels)["sample"];
  headingLevel: number;
  locale: string;
  timeZone: string;
}

/** The frame shows it while it has no page in it. Here it always has one. */
export const SamplePage = (_: SamplePageProps) => null;
