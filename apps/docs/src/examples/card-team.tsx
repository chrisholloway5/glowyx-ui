import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "glowyx-ui";

const people = [
  { name: "Ana Silva", initials: "AS", role: "Owner" },
  { name: "Ben Okafor", initials: "BO", role: "Editor" },
  { name: "Chloé Martin", initials: "CM", role: "Viewer" },
];

export default function CardTeam() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle render={<h4 />}>Team</CardTitle>
        <CardDescription>Three people have access to this project.</CardDescription>
        <CardAction>
          <Badge variant="secondary">3 members</Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3 text-sm">
          {people.map((person) => (
            <li key={person.name} className="flex items-center gap-3">
              <Avatar size="sm" aria-hidden="true">
                <AvatarFallback>{person.initials}</AvatarFallback>
              </Avatar>
              <span className="flex-1">{person.name}</span>
              <Badge variant="outline">{person.role}</Badge>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button variant="outline" size="sm">
          Invite
        </Button>
      </CardFooter>
    </Card>
  );
}
