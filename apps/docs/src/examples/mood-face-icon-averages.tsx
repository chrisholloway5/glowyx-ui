import {
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMedia,
  ItemTitle,
  MoodFaceIcon,
} from "glowyx-ui";

const questions = [
  { name: "The people at the desk", average: 4.8 },
  { name: "Your room", average: 4.1 },
  { name: "Breakfast", average: 3.2 },
  { name: "How quiet it was", average: 1.7 },
];

export default function MoodFaceIconAverages() {
  return (
    <ItemList variant="card" aria-label="What guests say" className="max-w-sm">
      {questions.map(({ name, average }) => (
        <Item key={name}>
          <ItemMedia>
            <MoodFaceIcon size={32} look="solid" value={average} min={1} max={5} />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription>{average} of 5</ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemList>
  );
}
