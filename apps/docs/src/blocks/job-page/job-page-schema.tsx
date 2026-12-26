import type { company, Job } from "./job-page-data";

/** How far a zone is from Greenwich as a day ends there: "+01:00". */
function offsetOf(day: string, timeZone: string): string {
  const name = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(new Date(`${day}T22:00:00Z`))
    .find(({ type }) => type === "timeZoneName")?.value;
  return name?.replace("GMT", "") || "Z";
}

const unit = { hour: "HOUR", month: "MONTH", year: "YEAR" };

/** One job as schema.org has it. What isn't there is left out as it is written. */
const factsOf = (
  { title, posted, closes, kind, pay, place, remote, countries }: Job,
  company: { name: string; href?: string },
  description: string,
  timeZone: string,
  url: string | undefined,
) => ({
  "@context": "https://schema.org",
  "@type": "JobPosting",
  title,
  description,
  url,
  datePosted: posted,
  // A day belongs to the job whole. As a day alone, search engines would end it as it begins.
  validThrough: closes && `${closes}T23:59:59${offsetOf(closes, timeZone)}`,
  employmentType: kind.replace("-", "_").toUpperCase(),
  hiringOrganization: { "@type": "Organization", name: company.name, sameAs: company.href },
  jobLocation: place && {
    "@type": "Place",
    address: {
      "@type": "PostalAddress",
      addressLocality: place.city,
      addressCountry: place.country,
    },
  },
  jobLocationType: remote ? "TELECOMMUTE" : undefined,
  applicantLocationRequirements: countries?.map((name) => ({ "@type": "Country", name })),
  baseSalary: pay
    ? {
        "@type": "MonetaryAmount",
        currency: pay.currency,
        value: {
          "@type": "QuantitativeValue",
          ...(pay.max === undefined
            ? { value: pay.min }
            : { minValue: pay.min, maxValue: pay.max }),
          unitText: unit[pay.per],
        },
      }
    : undefined,
  directApply: true,
});

/** What search engines list a job from: one `script` that nobody sees and no browser runs. */
export function JobPageFacts({
  job,
  company: ours,
  description,
  timeZone,
  url,
}: {
  job: Job;
  company: typeof company;
  description: string;
  timeZone: string;
  url?: string | undefined;
}) {
  const json = JSON.stringify(factsOf(job, ours, description, timeZone, url));
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: React would write quotation marks as entities, which a script doesn't read. No tag gets through.
      dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }}
    />
  );
}
