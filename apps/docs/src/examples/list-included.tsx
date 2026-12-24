import { List, ListItem } from "glowyx-ui";

const features = [
  { name: "Unlimited projects", included: true },
  { name: "Daily backups, kept for 30 days", included: true },
  { name: "Guests who can comment", included: true },
  { name: "Sign-in with your company account", included: false },
];

export default function ListIncluded() {
  return (
    <List marker="check" size="sm">
      {features.map(({ name, included }) => (
        <ListItem
          key={name}
          marker={included ? "check" : "cross"}
          markerLabel={included ? "Included" : "Not included"}
          className={included ? undefined : "text-muted-foreground"}
        >
          {name}
        </ListItem>
      ))}
    </List>
  );
}
