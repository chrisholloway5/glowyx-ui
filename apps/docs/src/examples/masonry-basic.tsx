import { Card, CardContent, Masonry } from "glowyx-ui";

const notes = [
  { from: "Room 4", text: "The bed by the window. We saw the boats leave every morning." },
  { from: "Room 1", text: "Quiet." },
  {
    from: "Room 7",
    text: "We came for one night and stayed for four. Somebody had put a hot water bottle under the blanket, and at breakfast they knew already how we like our eggs.",
  },
  { from: "Room 2", text: "Ask for the way to the old quarry. It isn't on any map." },
  { from: "Room 5", text: "The stairs are steep. The view from up there makes up for it." },
  {
    from: "Room 3",
    text: "Our dog has never slept that well. There was a bowl, a towel for the sand and a biscuit on the pillow, which he found before we did.",
  },
  { from: "Room 6", text: "See you in May!" },
  { from: "Room 1", text: "The bread is baked in the house. Get up for it." },
];

export default function MasonryBasic() {
  return (
    <Masonry columns={{ base: 1, sm: 2, lg: 3 }} gap={4} aria-label="Guest book" render={<ul />}>
      {notes.map(({ from, text }) => (
        <Card key={text}>
          <CardContent className="flex flex-col gap-2">
            <p>{text}</p>
            <p className="text-muted-foreground text-sm">{from}</p>
          </CardContent>
        </Card>
      ))}
    </Masonry>
  );
}
