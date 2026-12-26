import {
  Button,
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ScrollBox,
  ScrollStage,
} from "glowyx-ui";

export default function ScrollStageCard() {
  return (
    <ScrollBox
      axis="y"
      label="The evening course"
      className="h-96 w-full rounded-lg border border-border bg-background"
    >
      <p className="mx-auto max-w-sm px-6 pt-10 pb-44 text-muted-foreground">
        Scroll down in this box. The button on the card can be pressed all the way.
      </p>
      <ScrollStage amount={0.3} className="mx-auto max-w-sm px-6">
        <Card>
          <CardHeader>
            <CardTitle>Bake bread with four ingredients</CardTitle>
            <CardDescription>Six evenings in the kitchen of the community centre.</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button size="sm">Take a place</Button>
          </CardFooter>
        </Card>
      </ScrollStage>
      <div className="h-56" />
    </ScrollBox>
  );
}
