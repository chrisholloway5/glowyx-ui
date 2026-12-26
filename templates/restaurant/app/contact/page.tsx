import { ContactDetails, Link, Section, SectionTitle } from "glowyx-ui";
import { HoursTable, OpenNow } from "@/components/opening";
import { PageHead } from "@/components/page-head";
import { RoomPicture } from "@/components/room-picture";
import { pages, place, site } from "@/content/site";
import { way } from "@/content/words";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.way);

export default function Way() {
  const { lines, city, postcode } = place.address;
  const map = `https://www.openstreetmap.org/search?query=${encodeURIComponent([...lines, city, postcode].join(", "))}`;
  return (
    <>
      <PageHead title={pages.way.title} text={way.text}>
        <OpenNow className="mt-5" />
      </PageHead>
      <Section spacing="sm" width="xl">
        <RoomPicture name="house" first />
      </Section>
      <Section width="lg">
        <div className="grid gap-x-16 gap-y-14 @3xl:grid-cols-2">
          <div>
            <SectionTitle className="text-4xl">{way.come}</SectionTitle>
            <dl className="mt-6 grid gap-6">
              {way.ways.map(({ name, text }) => (
                <div key={name} className="border-border border-t pt-5">
                  <dt className="font-serif text-2xl">{name}</dt>
                  <dd className="mt-1 max-w-prose text-pretty text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="grid content-start gap-14">
            <div>
              <h2 className="text-4xl">{way.hours}</h2>
              <HoursTable className="mt-6" />
            </div>
            <div>
              <ContactDetails
                place={place}
                show={["address", "phone", "email"]}
                notes={{ email: site.reply }}
                from="GB"
                directionsHref={false}
              />
              <p className="mt-6">
                <Link href={map} external>
                  {way.map}
                </Link>
              </p>
              <p className="mt-1 text-muted-foreground text-sm">{way.mapNote}</p>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
