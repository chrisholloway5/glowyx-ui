import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "glowyx-ui";

export default function CardBasic() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Pro plan</CardTitle>
        <CardDescription>For teams that ship every week.</CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm">
            Compare
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="text-sm">
        Unlimited projects, preview deploys and priority support.
      </CardContent>
      <CardFooter>
        <Button className="w-full">Upgrade</Button>
      </CardFooter>
    </Card>
  );
}
