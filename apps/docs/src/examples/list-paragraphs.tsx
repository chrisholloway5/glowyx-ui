import { List, ListItem } from "glowyx-ui";

export default function ListParagraphs() {
  return (
    <List marker="number" spacing="roomy" className="max-w-prose">
      <ListItem>
        <h3 className="font-semibold text-xl leading-snug">Send us the form</h3>
        <p className="mt-1">You get an answer within two working days, also when it is no.</p>
      </ListItem>
      <ListItem>
        <h3 className="font-semibold text-xl leading-snug">Talk to the team</h3>
        <p className="mt-1">An hour by video or in the office. Bring your questions:</p>
        <List marker="dash">
          <ListItem>what a normal week looks like</ListItem>
          <ListItem>who you would work with</ListItem>
        </List>
      </ListItem>
    </List>
  );
}
