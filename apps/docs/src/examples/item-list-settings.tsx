import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMedia,
  ItemTitle,
  Switch,
} from "glowyx-ui";
import { CalendarIcon, CloudIcon, MessageSquareIcon } from "lucide-react";

const connections = [
  { name: "Calendar", text: "Shows your free hours to people who book.", icon: CalendarIcon },
  { name: "Chat", text: "Sends a message when a booking changes.", icon: MessageSquareIcon },
  { name: "File storage", text: "Keeps a copy of every invoice.", icon: CloudIcon },
];

export default function ItemListSettings() {
  return (
    <ItemList variant="separated" size="lg" aria-label="Connections" className="max-w-xl">
      {connections.map(({ name, text, icon: Icon }) => (
        <Item key={name}>
          <ItemMedia>
            <Icon />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription lines={3}>{text}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Switch aria-label={name} defaultChecked={name === "Calendar"} />
          </ItemActions>
        </Item>
      ))}
    </ItemList>
  );
}
