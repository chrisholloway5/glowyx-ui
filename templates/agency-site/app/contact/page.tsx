import { Link, Section, SectionTitle } from "glowyx-ui";
import { ContactBooking } from "@/components/contact-booking/contact-booking";
import { Flight } from "@/components/flight";
import { groundOf } from "@/components/ground";
import { Picture } from "@/components/picture";
import { Talk, TalkWithoutScripts } from "@/components/talk";
import { visit } from "@/content/heads";
import { address, email, hours, phone, stepFree } from "@/content/office";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";
import { officeSchema } from "@/lib/office-schema";
import { allPeople } from "@/lib/people";
import { allServices } from "@/lib/services";
import { StructuredData } from "@/lib/structured-data";

export const metadata = metadataOf(pages.contact);

export default function Contact() {
  const [host] = allPeople();
  return (
    <>
      <StructuredData data={officeSchema()} />
      <ContactBooking
        headingLevel={1}
        width="lg"
        host={
          host
            ? {
                id: host.id,
                name: host.name,
                role: host.role,
                picture: <Picture file={host.picture} alt="" sizes="5rem" />,
              }
            : null
        }
        form={
          <>
            <TalkWithoutScripts phone={phone} email={email} />
            <div className="noscript:hidden">
              <Talk
                host={host?.name}
                headingLevel={2}
                about={Object.fromEntries(allServices().map(({ id, name }) => [id, name]))}
              />
            </div>
          </>
        }
      />
      <Flight from="paper" to="lime" steps={8} who={[{ cut: "cut-orla.webp", on: 4 }]} />
      <div className={groundOf.lime}>
        <Section>
          <div className="grid grid-cols-1 gap-x-12 gap-y-10 @4xl/section:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] @4xl/section:items-end">
            <div className="min-w-0">
              <SectionTitle>{visit.title}</SectionTitle>
              <address className="mt-6 font-[family-name:var(--font-sans)] text-lg/8 not-italic">
                {address.street}
                <br />
                {[address.postcode, address.city].filter(Boolean).join(" ")}
                <br />
                {address.country}
              </address>
              <p className="mt-4 text-lg/8">{hours}</p>
              {stepFree && (
                <p
                  id="without-a-step"
                  className="mt-4 max-w-[42ch] scroll-mt-8 text-pretty text-lg/8"
                >
                  {stepFree}
                </p>
              )}
              <p className="mt-4 text-lg/8">
                <Link href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</Link>
                <br />
                <Link href={`mailto:${email}`} className="wrap-anywhere">
                  {email}
                </Link>
              </p>
            </div>
            <Picture
              file={visit.picture.file}
              alt={visit.picture.alt}
              sizes="(min-width: 76rem) 40rem, 92vw"
              className="h-auto w-full"
            />
          </div>
        </Section>
      </div>
      <Flight
        from="lime"
        to="ink"
        steps={9}
        side="start"
        who={[{ cut: "cut-down.webp", on: 4, walks: true }]}
      />
    </>
  );
}
