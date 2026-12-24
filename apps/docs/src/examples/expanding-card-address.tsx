"use client";

import {
  addressField,
  CardContent,
  CardDescription,
  CardTitle,
  ExpandingCard,
  ExpandingCardClose,
  ExpandingCardContent,
  ExpandingCardPreview,
  ExpandingCardTitle,
  ExpandingCardTrigger,
  useAddressState,
} from "glowyx-ui";

const notes = [
  {
    id: "opening",
    title: "Opening hours in January",
    lead: "Shorter days, and closed on the 6th.",
    text: "We open at ten and close at four until the end of the month. The café keeps its usual hours.",
  },
  {
    id: "lift",
    title: "The lift is being replaced",
    lead: "Use the ramp in the courtyard.",
    text: "The work takes three weeks. Ring at the side door and somebody comes down to open the goods lift.",
  },
];

const fields = { note: addressField.text() };

export default function ExpandingCardAddress() {
  const [{ note }, setState] = useAddressState(fields, { prefix: "news-" });

  return (
    <div className="grid w-full max-w-2xl gap-5 sm:grid-cols-2">
      {notes.map(({ id, title, lead, text }) => (
        <ExpandingCard
          key={id}
          open={note === id}
          onOpenChange={(open) => setState({ note: open ? id : "" })}
        >
          <ExpandingCardPreview>
            <CardContent className="flex flex-col gap-1.5">
              <CardTitle render={<h4 />}>
                <ExpandingCardTrigger>{title}</ExpandingCardTrigger>
              </CardTitle>
              <CardDescription>{lead}</CardDescription>
            </CardContent>
          </ExpandingCardPreview>
          <ExpandingCardContent>
            <ExpandingCardClose />
            <div className="flex flex-col gap-4 p-6 pe-16 sm:p-8 sm:pe-16">
              <ExpandingCardTitle>{title}</ExpandingCardTitle>
              <p className="text-muted-foreground">{lead}</p>
              <p>{text}</p>
            </div>
          </ExpandingCardContent>
        </ExpandingCard>
      ))}
    </div>
  );
}
