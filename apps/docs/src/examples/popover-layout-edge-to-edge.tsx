import {
  Avatar,
  AvatarFallback,
  Button,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";

const news = [
  { who: "Mara Lindqvist", initials: "ML", what: "commented on “Autumn poster”", when: "4 min" },
  { who: "Tomás Rey", initials: "TR", what: "finished “Shop photos”", when: "1 h" },
  { who: "Ada Okafor", initials: "AO", what: "asked you to review “Price list”", when: "3 h" },
  { who: "Jonas Weber", initials: "JW", what: "moved “Trade fair” to May", when: "Mon" },
];

export default function PopoverLayoutEdgeToEdge() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>What’s new</PopoverTrigger>
      <PopoverContent size="lg" padding="none">
        <PopoverHeader>
          <PopoverTitle>What’s new</PopoverTitle>
        </PopoverHeader>
        <PopoverBody>
          <ul className="divide-y divide-border border-border border-y">
            {news.map(({ who, initials, what, when }) => (
              <li key={who} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted">
                <Avatar size="sm">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <p className="min-w-0 flex-1">
                  <span className="font-medium">{who}</span> {what}
                </p>
                <span className="text-muted-foreground text-xs">{when}</span>
              </li>
            ))}
          </ul>
        </PopoverBody>
        <PopoverFooter>
          <Button size="sm" variant="ghost">
            Mark all as read
          </Button>
        </PopoverFooter>
      </PopoverContent>
    </Popover>
  );
}
