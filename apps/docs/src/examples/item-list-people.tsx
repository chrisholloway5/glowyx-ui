import {
  Avatar,
  AvatarFallback,
  IconButton,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMedia,
  ItemMeta,
  ItemTitle,
} from "glowyx-ui";
import { MailIcon } from "lucide-react";

const people = [
  { id: "ana", name: "Ana Silva", initials: "AS", role: "Design lead", place: "Lisbon" },
  { id: "ben", name: "Ben Okafor", initials: "BO", role: "Engineer", place: "Lagos" },
  { id: "chloe", name: "Chloé Martin", initials: "CM", role: "Customer support", place: "Lyon" },
  { id: "dev", name: "Dev Patel", initials: "DP", role: "Engineer, on leave", place: "Leeds" },
];

export default function ItemListPeople() {
  return (
    <ItemList aria-label="Team" className="max-w-xl">
      {people.map((person) => (
        <Item key={person.id} href={`#${person.id}`}>
          <ItemMedia>
            <Avatar>
              <AvatarFallback>{person.initials}</AvatarFallback>
            </Avatar>
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{person.name}</ItemTitle>
            <ItemDescription>{person.role}</ItemDescription>
          </ItemContent>
          <ItemMeta>{person.place}</ItemMeta>
          <ItemActions visibility="hover">
            <IconButton size="sm" variant="ghost" label={`Write to ${person.name}`}>
              <MailIcon />
            </IconButton>
          </ItemActions>
        </Item>
      ))}
    </ItemList>
  );
}
