import { Section, SectionHeader, SectionTitle } from "glowyx-ui";
import type { ReactNode } from "react";
import type { Person } from "@/lib/people";
import { Text } from "./text";

/** Those who don't lead: a name, what they do, and what their file says of them. */
export function OneLineEach({ title, people }: { title: ReactNode; people: readonly Person[] }) {
  return (
    <Section spacing="sm">
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
      </SectionHeader>
      <ul className="m-0 grid list-none grid-cols-1 border-foreground border-t p-0">
        {people.map(({ id, name, role, file }) => (
          <li
            key={id}
            className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-1 border-border border-b py-5 md:grid-cols-12 md:items-baseline"
          >
            <h3 className="wrap-anywhere min-w-0 font-semibold text-lg/6 md:col-span-3">{name}</h3>
            <p className="min-w-0 text-muted-foreground text-sm/6 md:col-span-3">{role}</p>
            <div className="min-w-0 max-md:mt-1 md:col-span-6">
              <Text file={file} />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
