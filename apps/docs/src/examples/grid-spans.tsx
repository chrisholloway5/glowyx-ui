import { Card, CardDescription, CardHeader, CardTitle, Grid, LayoutItem } from "glowyx-ui";

const news = [
  { title: "The reading room opens again", text: "New lamps, old tables, and twice the seats." },
  { title: "Late on Thursdays", text: "Until nine, from March." },
  { title: "Lending tools", text: "Drills, ladders and a sewing machine." },
  { title: "Story hour", text: "Saturdays at ten, in four languages." },
];

export default function GridSpans() {
  return (
    <Grid columns={{ base: 1, sm: 2, lg: 3 }} gap={4} width="fill">
      {news.map(({ title, text }, i) => (
        <LayoutItem key={title} columnSpan={i === 0 ? 2 : 1} render={<Card />}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
        </LayoutItem>
      ))}
    </Grid>
  );
}
