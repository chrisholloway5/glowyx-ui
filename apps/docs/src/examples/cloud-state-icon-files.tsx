import {
  Button,
  CloudStateIcon,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMedia,
  ItemTitle,
} from "glowyx-ui";

const files = [
  { name: "Floor plan.pdf", state: "saved", words: "Saved at 9:12" },
  { name: "Photographs", state: "saving", words: "18 of 240 saved" },
  {
    name: "Budget.xlsx",
    state: "conflict",
    words: "Changed by you and by Ines",
    action: "Compare",
  },
  { name: "Contract.docx", state: "error", words: "The storage is full", action: "Try again" },
] as const;

export default function CloudStateIconFiles() {
  return (
    <ItemList variant="card" aria-label="Files" className="max-w-md">
      {files.map(({ name, state, words, ...file }) => (
        <Item key={name}>
          <ItemMedia>
            <CloudStateIcon
              state={state}
              className={state === "error" ? "text-destructive" : undefined}
            />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription>{words}</ItemDescription>
          </ItemContent>
          {"action" in file && (
            <ItemActions>
              <Button size="sm" variant="outline">
                {file.action}
              </Button>
            </ItemActions>
          )}
        </Item>
      ))}
    </ItemList>
  );
}
