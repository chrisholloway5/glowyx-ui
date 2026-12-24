import {
  Badge,
  ExpandingCard,
  ExpandingCardClose,
  ExpandingCardContent,
  ExpandingCardPreview,
  ExpandingCardShared,
  ExpandingCardTitle,
  ExpandingCardTrigger,
  SeededArt,
} from "glowyx-ui";

const rooms = [
  {
    name: "Attic studio",
    state: "Free today",
    seats: "4 seats",
    about: "Two desks under the roof window, and a door that shuts.",
  },
  {
    name: "Long table",
    state: "From 14:00",
    seats: "12 seats",
    about: "One table for a whole team, with a screen at each end.",
  },
  {
    name: "Garden room",
    state: "Free today",
    seats: "8 seats",
    about: "Opens onto the yard. Bring a jumper before ten.",
  },
];

export default function ExpandingCardListRow() {
  return (
    <ul className="flex w-full max-w-md flex-col gap-2">
      {rooms.map(({ name, state, seats, about }) => (
        <li key={name}>
          <ExpandingCard size="full">
            <ExpandingCardPreview className="flex-row items-center gap-3 rounded-lg p-3">
              <ExpandingCardShared name="art" className="size-12 shrink-0 rounded-md">
                <SeededArt seed={name} className="size-full" />
              </ExpandingCardShared>
              <h4 className="min-w-0 flex-1 font-medium">
                <ExpandingCardTrigger>{name}</ExpandingCardTrigger>
              </h4>
              <Badge variant="secondary">{state}</Badge>
            </ExpandingCardPreview>
            <ExpandingCardContent>
              <ExpandingCardClose />
              <ExpandingCardShared name="art" className="h-64">
                <SeededArt seed={name} className="size-full" />
              </ExpandingCardShared>
              <div className="mx-auto flex w-full max-w-2xl flex-col items-start gap-4 p-6 sm:py-10">
                <Badge variant="secondary">{state}</Badge>
                <ExpandingCardTitle>{name}</ExpandingCardTitle>
                <p>{about}</p>
                <p className="text-muted-foreground">
                  {seats}. The kitchen on the ground floor is for everybody.
                </p>
              </div>
            </ExpandingCardContent>
          </ExpandingCard>
        </li>
      ))}
    </ul>
  );
}
