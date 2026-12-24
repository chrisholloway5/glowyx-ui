"use client";

import {
  Avatar,
  AvatarFallback,
  HoverCard,
  HoverCardContent,
  HoverCardFacts,
  HoverCardHeader,
  HoverCardTrigger,
} from "glowyx-ui";

interface Person {
  name: string;
  role: string;
  open: number;
}

/** Stands in for a request to your server. */
async function getPerson(): Promise<Person> {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  return { name: "Tomás Ferreira", role: "Backend engineer", open: 7 };
}

export default function HoverCardLoading() {
  return (
    <p className="text-sm">
      Assigned to{" "}
      <HoverCard load={getPerson} cacheKey="person:tomas">
        <HoverCardTrigger>Tomás Ferreira</HoverCardTrigger>
        <HoverCardContent>
          {(person: Person) => (
            <>
              <HoverCardHeader
                avatar={
                  <Avatar size="lg">
                    <AvatarFallback>TF</AvatarFallback>
                  </Avatar>
                }
                name={person.name}
                description={person.role}
              />
              <HoverCardFacts items={[{ label: "Open issues", value: person.open }]} />
            </>
          )}
        </HoverCardContent>
      </HoverCard>{" "}
      two days ago
    </p>
  );
}
