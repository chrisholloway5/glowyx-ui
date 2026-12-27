import { Container, Section, SectionDescription, SectionHeader, SectionTitle } from "glowyx-ui";
import { notFound } from "next/navigation";
import { FeaturesServices } from "@/components/features-services/features-services";
import { Flight } from "@/components/flight";
import { groundOf } from "@/components/ground";
import { QuestionsSplit } from "@/components/questions-split/questions-split";
import { StairBoard } from "@/components/stair-board";
import { StairTitle } from "@/components/stair-title";
import { StepsTimeline } from "@/components/steps-timeline/steps-timeline";
import { board } from "@/content/board";
import { heads } from "@/content/heads";
import { hasPage, pageOfService, pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";
import { allServices } from "@/lib/services";

export const metadata = metadataOf(pages.services);

export default function Services() {
  if (!hasPage(pages.services)) notFound();
  const services = allServices();
  const hasBoard = services.some((service) => service.hasBoard);
  return (
    <>
      <div className="stair-room">
        <Container size="lg" className="pt-[clamp(1rem,6vw,5rem)]">
          <StairTitle title={heads.services.title} below="lime" />
        </Container>
      </div>
      <div className={groundOf.lime}>
        <FeaturesServices
          services={services.map((service) => ({
            id: service.id,
            name: service.name,
            text: service.what,
            includes: service.includes,
            price: service.price,
            href: pageOfService(service).href,
          }))}
        />
      </div>
      {hasBoard && (
        <>
          <Flight
            from="lime"
            to="ink"
            steps={8}
            side="start"
            who={[{ cut: "cut-tomas.webp", on: 4 }]}
          />
          <div className={groundOf.ink}>
            <Section>
              <SectionHeader>
                <SectionTitle>{board.title}</SectionTitle>
                <SectionDescription>{board.description}</SectionDescription>
              </SectionHeader>
              <StairBoard contact={pages.contact.href} />
            </Section>
          </div>
          <Flight from="ink" to="paper" steps={6} />
        </>
      )}
      <StepsTimeline />
      <QuestionsSplit />
      <Flight
        from="paper"
        to="ink"
        steps={9}
        side="start"
        who={[{ cut: "cut-hanneke.webp", on: 3 }]}
      />
    </>
  );
}
