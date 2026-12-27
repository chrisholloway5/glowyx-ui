import { Section } from "glowyx-ui";
import { notFound } from "next/navigation";
import { Flight } from "@/components/flight";
import { groundOf } from "@/components/ground";
import { OneLineEach } from "@/components/one-line-each";
import { PeopleStair } from "@/components/people-stair";
import { Picture } from "@/components/picture";
import { TeamHiring } from "@/components/team-hiring/team-hiring";
import { TeamLeaders } from "@/components/team-leaders/team-leaders";
import { Text } from "@/components/text";
import { heads } from "@/content/heads";
import { hasPage, pageOfJob, pages } from "@/content/site";
import { allJobs } from "@/lib/jobs";
import { metadataOf } from "@/lib/metadata";
import { allPeople, type Person } from "@/lib/people";

export const metadata = metadataOf(pages.people);

const pictureOf = ({ picture, alt }: Person) => (
  <Picture file={picture} alt={alt} sizes="(min-width: 64rem) 28rem, 50vw" />
);

export default function People() {
  if (!hasPage(pages.people)) notFound();
  const people = allPeople();
  const leaders = people.filter(({ leads }) => leads);
  const others = people.filter(({ leads }) => !leads);
  return (
    <>
      <PeopleStair people={people}>
        <h1 className="max-w-[14ch] text-balance font-bold text-[clamp(2.5rem,9cqi,5rem)] leading-[0.98] tracking-[-0.045em]">
          {heads.people.title}
        </h1>
      </PeopleStair>
      <div className={groundOf.lime}>
        <Section spacing="sm">
          <p className="max-w-[46ch] text-pretty text-xl/8">{heads.people.description}</p>
        </Section>
      </div>
      <Flight
        from="lime"
        to="paper"
        steps={6}
        side="start"
        who={[{ cut: "cut-child.webp", on: 2 }]}
      />
      {leaders.length > 0 && (
        <TeamLeaders
          people={leaders.map((person) => ({
            id: person.id,
            name: person.name,
            role: person.role,
            picture: pictureOf(person),
            ...(person.words && { words: person.words, said: true }),
            about: <Text file={person.file} />,
          }))}
        />
      )}
      {others.length > 0 && <OneLineEach title={heads.people.others} people={others} />}
      <TeamHiring
        id="jobs"
        people={others.map((person) => ({
          id: person.id,
          name: person.firstName,
          picture: pictureOf(person),
        }))}
        places={allJobs()
          .filter(({ closed }) => !closed)
          .map((job) => ({
            role: job.title,
            href: pageOfJob(job).href,
            about: job.line,
            closes: job.closes,
            beside: job.beside,
          }))}
        now={new Date()}
      />
      <Flight from="paper" to="ink" steps={9} who={[{ cut: "cut-up.webp", on: 3, walks: true }]} />
    </>
  );
}
