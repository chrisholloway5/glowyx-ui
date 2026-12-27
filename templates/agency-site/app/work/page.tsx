import { Container } from "glowyx-ui";
import { notFound } from "next/navigation";
import { FeaturesProjects } from "@/components/features-projects/features-projects";
import { Flight } from "@/components/flight";
import { groundOf } from "@/components/ground";
import { cardsOf } from "@/components/project-cards";
import { StairTitle } from "@/components/stair-title";
import { heads } from "@/content/heads";
import { hasPage, pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";
import { allProjects } from "@/lib/projects";

export const metadata = metadataOf(pages.work);

export default function Work() {
  if (!hasPage(pages.work)) notFound();
  return (
    <>
      <div className="stair-room">
        <Container size="lg" className="pt-[clamp(1rem,6vw,5rem)]">
          <StairTitle title={heads.work.title} below="ink" />
        </Container>
      </div>
      <div className={groundOf.ink}>
        <FeaturesProjects
          title={pages.work.title}
          description={null}
          projects={cardsOf(allProjects())}
          more={null}
        />
      </div>
      <Flight from="ink" to="lime" steps={7} side="start" who={[]} />
      <Flight from="lime" to="ink" steps={10} who={[{ cut: "cut-joaquim.webp", on: 4 }]} />
    </>
  );
}
