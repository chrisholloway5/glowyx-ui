import {
  DocumentStateIcon,
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMeta,
  ItemTitle,
} from "glowyx-ui";

const contracts = [
  { name: "Lease for the studio", with: "Harbour Estates", state: "review", words: "With Ines" },
  { name: "Printing, 2026", with: "Ott and Daughters", state: "signed", words: "Signed on 3 May" },
  { name: "Photographs for the book", with: "Femi Adeyemi", state: "draft", words: "Draft" },
  { name: "Cleaning, 2025", with: "Bright Rooms", state: "archived", words: "Ended in April" },
] as const;

export default function DocumentStateIconContracts() {
  return (
    <ItemList variant="card" aria-label="Contracts" className="max-w-lg">
      {contracts.map(({ name, state, words, ...contract }) => (
        <Item key={name}>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription>{contract.with}</ItemDescription>
          </ItemContent>
          <ItemMeta className="flex items-center gap-2 text-foreground">
            <DocumentStateIcon state={state} className="data-[state=review]:text-info" />
            {words}
          </ItemMeta>
        </Item>
      ))}
    </ItemList>
  );
}
