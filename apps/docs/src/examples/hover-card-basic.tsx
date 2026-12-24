import {
  Avatar,
  AvatarFallback,
  Button,
  HoverCard,
  HoverCardActions,
  HoverCardContent,
  HoverCardFacts,
  HoverCardHeader,
  HoverCardTrigger,
} from "glowyx-ui";

export default function HoverCardBasic() {
  return (
    <p className="max-w-md text-sm">
      Can{" "}
      <HoverCard>
        <HoverCardTrigger>Mara Lindqvist</HoverCardTrigger>
        <HoverCardContent>
          <HoverCardHeader
            avatar={
              <Avatar size="lg">
                <AvatarFallback>ML</AvatarFallback>
              </Avatar>
            }
            name="Mara Lindqvist"
            description="Product designer"
          />
          <HoverCardFacts
            items={[
              { label: "Team", value: "Onboarding" },
              { label: "Local time", value: "10:42 in Malmö" },
            ]}
          />
          <HoverCardActions>
            <Button size="sm">Message</Button>
            <Button size="sm" variant="outline" nativeButton={false} render={<a href="#mara" />}>
              View profile
            </Button>
          </HoverCardActions>
        </HoverCardContent>
      </HoverCard>{" "}
      look at the empty state before we ship it? The text is final, the drawing isn’t.
    </p>
  );
}
