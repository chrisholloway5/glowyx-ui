import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Button,
  HoverCard,
  HoverCardActions,
  HoverCardContent,
  HoverCardGroup,
  HoverCardHeader,
  HoverCardTrigger,
} from "glowyx-ui";

const people = [
  { initials: "ML", name: "Mara Lindqvist", role: "Product designer" },
  { initials: "TF", name: "Tomás Ferreira", role: "Backend engineer" },
  { initials: "IM", name: "Ines Moreau", role: "Project lead" },
  { initials: "KO", name: "Kwame Osei", role: "Researcher" },
];

export default function HoverCardGroupExample() {
  return (
    <HoverCardGroup>
      <AvatarGroup>
        {people.map(({ initials, name, role }) => (
          <HoverCard key={name}>
            <HoverCardTrigger>
              <Avatar aria-hidden="true">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <span className="sr-only">{name}</span>
            </HoverCardTrigger>
            <HoverCardContent className="w-64">
              <HoverCardHeader name={name} description={role} />
              <HoverCardActions>
                <Button size="sm" variant="outline">
                  Message
                </Button>
              </HoverCardActions>
            </HoverCardContent>
          </HoverCard>
        ))}
      </AvatarGroup>
    </HoverCardGroup>
  );
}
