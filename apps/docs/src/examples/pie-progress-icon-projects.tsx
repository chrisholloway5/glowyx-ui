import {
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMeta,
  ItemTitle,
  PieProgressIcon,
} from "glowyx-ui";

const projects = [
  { name: "New kitchen", who: "Ines and Femi", done: 18, all: 26 },
  { name: "Garden wall", who: "Olek", done: 1, all: 40 },
  { name: "Website", who: "Mara", done: 12, all: 12 },
  { name: "Photo book", who: "Nobody yet", done: 0, all: 9 },
];

export default function PieProgressIconProjects() {
  return (
    <ItemList variant="card" aria-label="Projects" className="max-w-md">
      {projects.map(({ name, who, done, all }) => (
        <Item key={name}>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription>{who}</ItemDescription>
          </ItemContent>
          <ItemMeta className="flex items-center gap-2 text-foreground tabular-nums">
            {done} of {all} done
            <PieProgressIcon value={done / all} className="data-done:text-success" />
          </ItemMeta>
        </Item>
      ))}
    </ItemList>
  );
}
