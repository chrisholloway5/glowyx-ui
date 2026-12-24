import { Card, CardDescription, CardHeader, CardTitle, Grid } from "glowyx-ui";

const steps = [
  { title: "Pick a room", text: "See which ones are free this week, with their size and light." },
  { title: "Bring the plan", text: "Upload the floor plan, or measure with your phone." },
  { title: "Move the walls", text: "Try three layouts side by side and share the best one." },
];

export default function GridBasic() {
  return (
    <Grid columns={{ base: 1, md: 3 }} gap={4} width="fill">
      {steps.map(({ title, text }) => (
        <Card key={title}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </Grid>
  );
}
