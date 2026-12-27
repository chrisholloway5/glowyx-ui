import { Link } from "glowyx-ui";
import type { LegalPageProps } from "@/components/legal-page/legal-page";
import { address, email, name, phone, url } from "./office";
import { pages } from "./site";

/**
 * Who is behind this site. What has to stand here differs from country to country, so where only you can know something
 * there is a gap in square brackets, and the notice on top says so. Fill or delete each, and then empty `notices`.
 */
export const imprint = {
  title: pages.imprint.title,
  description: "Who answers for this website, and how you reach them.",
  notices: [
    {
      tone: "warning",
      text: `${name} is made up, and what stands in square brackets is missing. Which of it you need depends on your country and on the form of your company. Ask somebody who knows.`,
    },
  ],
  facts: [
    { label: "Office", value: name },
    { label: "Phone", value: <Link href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</Link> },
    { label: "Email", value: <Link href={`mailto:${email}`}>{email}</Link> },
  ],
  summary: [],
  parts: [
    {
      id: "who",
      title: "Who we are",
      clauses: [
        `${name}, ${[address.street, address.postcode, address.city, address.country].filter(Boolean).join(", ")}.`,
        "[The form of your company, such as a limited company, and its full name if it is another one.]",
        "[Who may sign for it, with first and last name.]",
      ],
    },
    {
      id: "registers",
      title: "Registers and numbers",
      clauses: [
        "[The register that you are in, and your number there.]",
        "[Your number for value added tax, if you have one.]",
      ],
    },
    {
      id: "profession",
      title: "Our profession",
      note: "Only for those whose title is protected, such as architects, engineers and lawyers.",
      clauses: [
        "[Your title, and the country that gave it.]",
        "[The chamber that watches over you, and where its rules can be read.]",
        "[Your insurance for mistakes, and where it holds.]",
      ],
    },
    {
      id: "pictures",
      title: "Words and pictures",
      clauses: [
        `The words on ${new URL(url).host} are by [who wrote them].`,
        "The models were drawn for this sample. [Who took your pictures.]",
      ],
    },
  ],
  versions: [],
} satisfies LegalPageProps;
