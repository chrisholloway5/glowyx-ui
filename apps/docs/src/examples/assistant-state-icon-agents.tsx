import {
  AssistantStateIcon,
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMedia,
  ItemTitle,
} from "glowyx-ui";

const agents = [
  { name: "Travel to Lisbon", state: "waiting", words: "Asks which of two flights to book" },
  { name: "Summary of 14 interviews", state: "thinking", words: "Reading the ninth" },
  { name: "Invoices from April", state: "error", words: "Can’t open the mailbox" },
  { name: "Names for the new shop", state: "idle", words: "Done: 20 ideas" },
] as const;

export default function AssistantStateIconAgents() {
  return (
    <ItemList variant="card" aria-label="Agents" className="max-w-md">
      {agents.map(({ name, state, words }) => (
        <Item key={name}>
          <ItemMedia>
            <AssistantStateIcon
              state={state}
              className="text-muted-foreground data-[state=error]:text-destructive data-[state=waiting]:text-info"
            />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription>{words}</ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemList>
  );
}
