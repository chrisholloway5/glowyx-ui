import { List, ListItem } from "glowyx-ui";

export default function ListBullets() {
  return (
    <List className="max-w-prose">
      <ListItem>Water the ferns twice a week, and the cactus once a month.</ListItem>
      <ListItem>
        Take the bins out on Tuesday evening:
        <List>
          <ListItem>paper in the blue one</ListItem>
          <ListItem>glass in the green one, without its lids, corks and paper labels</ListItem>
        </List>
      </ListItem>
      <ListItem>Leave the key with Mrs Okafor on the second floor.</ListItem>
    </List>
  );
}
