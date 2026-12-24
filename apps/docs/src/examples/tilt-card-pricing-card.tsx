import {
  Button,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  TiltCard,
} from "glowyx-ui";

export default function TiltCardPricingCard() {
  return (
    <TiltCard className="w-full max-w-sm">
      <CardHeader>
        <CardTitle render={<h4 />}>Team</CardTitle>
        <CardDescription>For up to ten people who ship together.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>
          <span className="font-extrabold text-4xl tabular-nums tracking-tight">$24</span>{" "}
          <span className="text-muted-foreground text-sm">a month</span>
        </p>
      </CardContent>
      <CardFooter>
        <Button className="w-full">Choose Team</Button>
      </CardFooter>
    </TiltCard>
  );
}
