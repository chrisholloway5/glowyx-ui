import type { Metadata } from "next";
import { componentDocs } from "../../../content/components";
import { catalogue } from "../../../content/nav";
import { PageHeader, Section, TextLink } from "../../../site/prose";

const description = `All ${componentDocs.length} components, and a dashboard built from them. Every component's page has a live preview, the code, the props and accessibility notes.`;

export const metadata: Metadata = { title: "Components", description };

export default function Components() {
  return (
    <div className="flex flex-col gap-14">
      <PageHeader title="Components">{description}</PageHeader>
      {catalogue.map(({ category, title, items }) => (
        <Section key={category} id={category} title={title}>
          <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {items.map((item) => (
              <li key={item.href} className="flex flex-col items-start gap-1">
                <TextLink href={item.href} className="font-medium">
                  {item.title}
                </TextLink>
                <p className="text-muted-foreground text-sm">{item.description}</p>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </div>
  );
}
