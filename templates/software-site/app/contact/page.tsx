import { ContactSplit } from "@/components/contact-split/contact-split";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.contact);

export default function Contact() {
  return <ContactSplit headingLevel={1} />;
}
