import { List, ListItem } from "glowyx-ui";
import { Clock, MapPin, Phone, TramFront } from "lucide-react";

export default function ListIcons() {
  return (
    <List spacing="roomy" tone="primary" className="max-w-sm">
      <ListItem icon={<MapPin />}>
        14 Harbour Lane, second courtyard, the door with the bell
      </ListItem>
      <ListItem icon={<TramFront />}>
        Tram 3 or 12 to Fish Market, then five minutes on foot
      </ListItem>
      <ListItem icon={<Clock />}>Tuesday to Saturday, from 10 to 6</ListItem>
      <ListItem icon={<Phone />}>Ring first for repairs</ListItem>
    </List>
  );
}
