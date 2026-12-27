import { cn } from "cn";
import {
  breadcrumbSchema,
  buttonVariants,
  Container,
  Section,
  SectionDescription,
  SectionHeader,
  SectionTitle,
  StructuredData,
} from "glowyx-ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Face } from "@/components/face";
import { FeaturesProjects } from "@/components/features-projects/features-projects";
import { Flight } from "@/components/flight";
import { groundOf } from "@/components/ground";
import { cardsOf } from "@/components/project-cards";
import { StairBoard } from "@/components/stair-board";
import { StairTitle } from "@/components/stair-title";
import { Text } from "@/components/text";
import { board } from "@/content/board";
import { url } from "@/content/office";
import { pageOfService, pages, talkAbout } from "@/content/site";
import { currency, locale, words } from "@/content/words";
import { addressesOf } from "@/lib/addresses";
import { metadataOf } from "@/lib/metadata";
import { allServices, type Service } from "@/lib/services";

export const dynamicParams = false;
export const generateStaticParams = () => addressesOf("service", allServices());

interface Props {
  params: Promise<{ service: string }>;
}
async function serviceOf({ params }: Props) {
  const { service: id } = await params;
  return allServices().find((service) => service.id === id) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return metadataOf(pageOfService(await serviceOf(props)));
}

function priceOf({ price }: Service): string | undefined {
  if (price === undefined || typeof price === "string") return price;
  const sum = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(price.amount);
  return price.from ? words.service.from(sum) : sum;
}

export default async function OneService(props: Props) {
  const service = await serviceOf(props);
  const { name, what, includes, ask, shown, hasBoard, file } = service;
  const price = priceOf(service);
  return (
    <>
      <StructuredData
        data={breadcrumbSchema(
          [{ label: pages.services.title, href: pages.services.href }, { label: name }],
          { site: url },
        )}
      />
      <div className="stair-room">
        <Container size="lg" className="pt-[clamp(1rem,6vw,5rem)]">
          <StairTitle title={name} below="lime" />
        </Container>
      </div>
      <div className={groundOf.lime}>
        <Section spacing="sm">
          <p className="max-w-[34ch] text-pretty text-2xl/8 @4xl/section:text-3xl/10">{what}</p>
          <dl className="mt-10 grid grid-cols-1 gap-x-8 gap-y-6 border-foreground border-t pt-6 @3xl/section:grid-cols-3">
            {price && (
              <div className="min-w-0">
                <dt className={term}>{words.service.price}</dt>
                <dd className="font-[family-name:var(--font-heading)] font-semibold text-2xl/8">
                  {price}
                </dd>
              </div>
            )}
            {includes.length > 0 && (
              <div className="min-w-0">
                <dt className={term}>{words.service.includes}</dt>
                {includes.map((each) => (
                  <dd key={each}>{each}</dd>
                ))}
              </div>
            )}
            <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] content-start gap-x-4">
              <dt className={cn(term, "col-start-2")}>{words.service.ask}</dt>
              <dd className="col-start-2">{ask.name}</dd>
              <dd className="col-start-2 text-muted-foreground">{ask.role}</dd>
              {/* It stands beside all three, and has nothing to say to whoever hears the page. */}
              <dd
                aria-hidden="true"
                className="col-start-1 row-span-4 row-start-1 aspect-4/5 w-20 overflow-hidden *:size-full *:object-cover"
              >
                <Face person={ask} />
              </dd>
            </div>
          </dl>
          <a
            href={talkAbout(service)}
            className={buttonVariants({ size: "lg", className: "mt-10 print:hidden" })}
          >
            {words.service.talk}
          </a>
        </Section>
      </div>
      <Section spacing="sm" className="pt-16 pb-24">
        <div className="mx-auto max-w-3xl">
          <Text file={file} />
        </div>
      </Section>
      {hasBoard && (
        <>
          <Flight from="paper" to="ink" steps={7} who={[{ cut: "cut-tomas.webp", on: 3 }]} />
          <div className={groundOf.ink}>
            <Section>
              <SectionHeader>
                <SectionTitle>{board.title}</SectionTitle>
                <SectionDescription>{board.description}</SectionDescription>
              </SectionHeader>
              <StairBoard contact={pages.contact.href} />
            </Section>
          </div>
          <Flight from="ink" to="paper" steps={6} side="start" />
        </>
      )}
      {shown.length > 0 && (
        <FeaturesProjects
          title={words.service.shown}
          description={null}
          projects={cardsOf(shown)}
          filter={false}
          more={{ label: words.allWork, href: pages.work.href }}
        />
      )}
      <Flight
        from="paper"
        to="ink"
        steps={9}
        side={hasBoard ? "end" : "start"}
        who={ask.cut ? [{ cut: ask.cut, on: 4 }] : []}
      />
    </>
  );
}

const term = "mb-1 text-muted-foreground text-sm";
