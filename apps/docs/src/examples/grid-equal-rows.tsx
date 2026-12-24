import { Button, Card, CardDescription, CardFooter, CardHeader, CardTitle, Grid } from "glowyx-ui";

const courses = [
  { title: "Bread", text: "One dough, four loaves." },
  {
    title: "Knife skills",
    text: "How to hold it, how to sharpen it, and how to get through a crate of onions without tears.",
  },
  { title: "Preserves", text: "Jam, pickles and chutney from what the market has too much of." },
  { title: "Pasta", text: "By hand." },
];

export default function GridEqualRows() {
  return (
    <Grid columns={{ base: 1, sm: 2 }} rowHeight="equal" gap={4} width="fill">
      {courses.map(({ title, text }) => (
        <Card key={title}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
          {/* The cards are of one height, and mt-auto brings the buttons into line. */}
          <CardFooter className="mt-auto">
            <Button variant="outline" size="sm" aria-label={`Book ${title}`}>
              Book
            </Button>
          </CardFooter>
        </Card>
      ))}
    </Grid>
  );
}
