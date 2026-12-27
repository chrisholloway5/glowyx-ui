import {
  buttonVariants,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionTitle,
} from "glowyx-ui";
import {
  SiteHeaderOnePage,
  SiteHeaderOnePageBar,
  type SiteHeaderOnePageProps,
} from "../blocks/site-header-one-page/site-header-one-page";
import { action, parts } from "../blocks/site-header-one-page/site-header-one-page-data";

/** What stands in each part, one line for each thing. */
const lines: Record<string, readonly string[]> = {
  programme: [
    "Friday, 10:00: The bridge that was built twice",
    "Friday, 14:00: Maps drawn from memory",
    "Saturday, 9:30: A morning with the tide keepers",
    "Saturday, 16:00: What the river left us",
  ],
  people: [
    "Oda Fennimar, who mends clocks in towers",
    "Tobiah Reskell, keeper of the ferry log",
    "Imre Castellow, who draws the harbour each year",
  ],
  place: [
    "The Old Ropeworks, 3 Quay Lane, Varrowby",
    "Four minutes on foot from the station",
    "The hall has no steps, and a loop for hearing aids",
  ],
  tickets: ["Both days: 85", "One day: 50", "Under 18, and whoever comes along to help: free"],
  questions: [
    "Can I give my ticket to somebody else? Yes, until the morning itself.",
    "Is there lunch? Yes, on both days, and it is in the price.",
  ],
};

/** A whole small page: the header, its five parts, and the bar at a phone's foot as the last thing on it. */
export default function OnePage(props: SiteHeaderOnePageProps) {
  const shown = props.parts ?? parts;
  return (
    <>
      <SiteHeaderOnePage opening="get-ticket" {...props} />
      <Section id="top">
        <SectionHeader>
          <SectionTitle>Two days about what towns remember</SectionTitle>
          <SectionDescription>
            Talks, walks and one long table by the water. Varrowby, 18 and 19 September.
          </SectionDescription>
        </SectionHeader>
        <SectionActions>
          <a id="get-ticket" href={action?.href} className={buttonVariants({ size: "lg" })}>
            {action?.label}
          </a>
        </SectionActions>
      </Section>
      {shown.map(({ id, label }) => (
        <Section key={id} id={id} separate>
          <SectionHeader>
            <SectionTitle>{label}</SectionTitle>
          </SectionHeader>
          <ul className="m-0 grid list-none gap-0 p-0">
            {lines[id]?.map((line) => (
              <li key={line} className="border-border border-t py-4">
                {line}
              </li>
            ))}
          </ul>
        </Section>
      ))}
      <p className="border-border border-t px-4 py-8 text-center text-muted-foreground text-sm">
        The Varrowby Gathering, for the ninth time
      </p>
      <SiteHeaderOnePageBar
        {...(props.parts && { parts: props.parts })}
        {...(props.labels && { labels: props.labels })}
      />
    </>
  );
}
