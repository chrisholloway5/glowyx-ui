import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  GlowBorder,
} from "glowyx-ui";

export default function GlowBorderFeaturedCard() {
  return (
    <div className="grid w-full max-w-2xl gap-6 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Solo</CardTitle>
          <CardDescription>For one person and three projects.</CardDescription>
        </CardHeader>
        <CardContent>
          <span className="font-semibold text-3xl">€9</span> a month
        </CardContent>
        <CardFooter>
          <Button variant="outline" className="w-full">
            Choose Solo
          </Button>
        </CardFooter>
      </Card>
      <Card className="relative">
        <CardHeader>
          <CardTitle>Studio</CardTitle>
          <CardDescription>For a team, with as many projects as you like.</CardDescription>
          <CardAction>
            <Badge variant="secondary">Most chosen</Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          <span className="font-semibold text-3xl">€24</span> a month
        </CardContent>
        <CardFooter>
          <Button className="w-full">Choose Studio</Button>
        </CardFooter>
        <GlowBorder />
      </Card>
    </div>
  );
}
