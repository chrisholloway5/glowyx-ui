import { AvatarName, Card, CardContent, CardHeader, CardTitle } from "glowyx-ui";

const chats = [
  { id: "ana", name: "Ana María López", last: "See you at the station", unread: 3 },
  { id: "ben", name: "Ben Okafor", last: "The invoice is on its way to you", unread: 0 },
  { id: "chloe", name: "Chloé Martin", last: "Which of the two did you like?", unread: 128 },
];

export default function AvatarExtrasLinks() {
  return (
    <Card className="w-full max-w-xs">
      <CardHeader>
        <CardTitle render={<h4 />}>Messages</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-4">
          {chats.map((chat) => (
            <li key={chat.id}>
              <AvatarName
                name={chat.name}
                detail={chat.last}
                href={`#${chat.id}`}
                mark={chat.unread}
                markLabel={(count) => `${count} unread`}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
