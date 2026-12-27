import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Application } from "@/components/application";
import { Face } from "@/components/face";
import { Flight } from "@/components/flight";
import { JobPage } from "@/components/job-page/job-page";
import { files, type Job as JobOnPage, questions } from "@/components/job-page/job-page-data";
import { application } from "@/content/forms";
import { address, email, isSample, phone, timeZone, url } from "@/content/office";
import { jobsHref, pageOfJob, site } from "@/content/site";
import { currency, locale, words } from "@/content/words";
import { addressesOf } from "@/lib/addresses";
import { allJobs } from "@/lib/jobs";
import { metadataOf } from "@/lib/metadata";
import type { Person } from "@/lib/people";

export const dynamicParams = false;
export const generateStaticParams = () => addressesOf("job", allJobs());

interface Props {
  params: Promise<{ job: string }>;
}
async function jobOf({ params }: Props) {
  const { job: id } = await params;
  return allJobs().find((job) => job.id === id) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return metadataOf(pageOfJob(await jobOf(props)));
}

const faceOf = (person: Person) => ({
  name: person.name,
  role: person.role,
  picture: <Face person={person} />,
});

export default async function OneJob(props: Props) {
  const { closes, contract, pay, readers, ask, colleagues, ...rest } = await jobOf(props);
  const page = pageOfJob(await jobOf(props));
  const job: JobOnPage = {
    id: rest.id,
    title: rest.title,
    about: rest.about,
    ...(isSample && { sample: true }),
    where: rest.where,
    place: { city: address.city, country: address.countryCode },
    hours: rest.hours,
    kind: rest.kind,
    starts: rest.starts,
    pay: pay && { ...pay, currency },
    ...(contract && { contract }),
    posted: rest.posted,
    ...(closes && { closes }),
    closed: rest.closed,
  };
  const now = new Date().toISOString();
  const contact = { ...faceOf(ask), email, phone };
  return (
    <>
      <JobPage
        width="lg"
        job={job}
        company={{ name: site.name, href: url }}
        back={{ label: words.allPeople, href: jobsHref }}
        work={rest.work}
        needs={rest.needs}
        wishes={rest.wishes}
        people={colleagues.map(faceOf)}
        contact={contact}
        similar={allJobs()
          .filter((other) => other.id !== rest.id && !other.closed && !isOver(other.closes))
          .map((other) => ({
            title: other.title,
            href: pageOfJob(other).href,
            about: other.line,
          }))}
        url={new URL(page.href, url).href}
        paper={[new URL(page.href, url).href, phone, email].join(", ")}
        now={now}
        form={
          <Application
            job={job}
            timeZone={timeZone}
            now={now}
            contact={{ name: ask.name, email }}
            questions={questions}
            files={files}
            locale={locale}
            labels={{
              promise: application.promise(readers),
              privacy: application.privacy(readers),
            }}
          />
        }
      />
      <Flight
        from="paper"
        to="ink"
        steps={8}
        side="start"
        who={ask.cut ? [{ cut: ask.cut, on: 4 }] : []}
      />
    </>
  );
}

/** Whether its last day is over, by the day on which the site was built. */
const isOver = (closes: string | undefined) =>
  closes !== undefined && closes < new Date().toLocaleDateString("sv", { timeZone });
