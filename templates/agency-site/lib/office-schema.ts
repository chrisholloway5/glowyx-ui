import { address, email, name, phone, since, url } from "@/content/office";
import { site } from "@/content/site";
import type { SchemaObject } from "./structured-data";

/** The office in the words of search engines. For a law firm write "LegalService", for others "ProfessionalService". */
export const officeSchema = (): SchemaObject => ({
  "@type": "ProfessionalService",
  "@id": `${url}/#office`,
  name,
  url,
  description: site.description,
  email,
  telephone: phone,
  foundingDate: String(since),
  address: {
    "@type": "PostalAddress",
    streetAddress: address.street,
    postalCode: address.postcode,
    addressLocality: address.city,
    addressCountry: address.countryCode,
  },
});
