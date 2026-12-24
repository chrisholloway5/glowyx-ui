"use client";

import {
  Avatar,
  AvatarFallback,
  MentionText,
  PreviewCard,
  PreviewCardContent,
  PreviewCardTrigger,
} from "glowyx-ui";

const people: Record<string, { name: string; initials: string; job: string }> = {
  mina: { name: "Mina Okafor", initials: "MO", job: "Accounts, Lagos" },
  jonas: { name: "Jonas Weber", initials: "JW", job: "Support, Leipzig" },
};

export default function MentionTextCards() {
  return (
    <MentionText
      className="max-w-md text-sm"
      value="@[Mina Okafor](mina) and @[Jonas Weber](jonas) look after this customer."
      renderMention={({ id }) => {
        const person = people[id];
        if (!person) return undefined;
        return (
          <PreviewCard>
            <PreviewCardTrigger href={`/people/${id}`} className="no-underline hover:underline">
              @{person.name}
            </PreviewCardTrigger>
            <PreviewCardContent className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback>{person.initials}</AvatarFallback>
              </Avatar>
              <div className="text-sm">
                <p className="font-medium">{person.name}</p>
                <p className="text-muted-foreground">{person.job}</p>
              </div>
            </PreviewCardContent>
          </PreviewCard>
        );
      }}
    />
  );
}
