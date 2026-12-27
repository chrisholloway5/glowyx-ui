import { cn } from "cn";
import { Container } from "glowyx-ui";
import type { Metadata } from "next";
import { AllStairs } from "@/components/all-stairs";
import { CtaLight } from "@/components/cta-light/cta-light";
import { FeaturesProjects } from "@/components/features-projects/features-projects";
import { Flight } from "@/components/flight";
import { groundOf } from "@/components/ground";
import { HeroStatement } from "@/components/hero-statement/hero-statement";
import { LogosMarquee } from "@/components/logos-marquee/logos-marquee";
import { NumbersSplit } from "@/components/numbers-split/numbers-split";
import { Picture } from "@/components/picture";
import { cardsOf } from "@/components/project-cards";
import { StairTitle } from "@/components/stair-title";
import { home } from "@/content/home";
import { pages, site } from "@/content/site";
import { metadataOf } from "@/lib/metadata";
import { officeSchema } from "@/lib/office-schema";
import { allProjects, projectsOnHome } from "@/lib/projects";
import { StructuredData } from "@/lib/structured-data";

export const metadata: Metadata = {
  ...metadataOf(pages.home),
  title: { absolute: site.name },
};

export default function Home() {
  const all = allProjects();
  const projects = projectsOnHome();
  return (
    <>
      <StructuredData data={officeSchema()} />
      <div className="stair-room">
        <Container size="lg" className="pt-[clamp(1rem,6vw,5rem)]">
          <StairTitle title={home.title} below="lime" spread>
            <Picture
              file={home.picture.file}
              alt={home.picture.alt}
              sizes="(min-width: 60rem) 30vw, 92vw"
              isFirst
              className="in-the-air"
            />
          </StairTitle>
        </Container>
      </div>
      <div className={cn(groundOf.lime, "[--glowyx-type-scale:0.78]")}>
        <HeroStatement headingLevel={2} />
      </div>
      <Flight
        from="lime"
        to="paper"
        steps={11}
        side="start"
        who={[
          { cut: "cut-down.webp", on: 4, walks: true },
          { cut: "cut-orla.webp", on: -2 },
        ]}
      />
      {projects.length > 0 && <FeaturesProjects projects={cardsOf(projects)} filter={false} />}
      {all.length > 1 && (
        <>
          {" "}
          <Flight
            from="paper"
            to="ink"
            steps={9}
            who={[
              { cut: "cut-up.webp", on: 3, walks: true },
              { cut: "cut-child.webp", on: 9 },
            ]}
          />
          <div className={groundOf.ink}>
            <AllStairs projects={all} />
          </div>
        </>
      )}
      <NumbersSplit />
      <LogosMarquee />
      <CtaLight />
      <Flight
        from="paper"
        to="ink"
        steps={8}
        side="start"
        who={[{ cut: "cut-femi.webp", on: 2 }]}
      />
    </>
  );
}
