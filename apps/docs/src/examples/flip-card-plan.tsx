import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  FlipCard,
  FlipCardBack,
  FlipCardFront,
  FlipCardTrigger,
} from "glowyx-ui";
import { Check } from "lucide-react";

const included = [
  "Up to ten people",
  "100 GB for files",
  "A history of 90 days",
  "Help by email within a day",
];

export default function FlipCardPlan() {
  return (
    <FlipCard className="w-full max-w-xs">
      <FlipCardFront>
        <CardHeader>
          <CardTitle render={<h4 />}>Team</CardTitle>
          <CardDescription>For a small group that works on the same things.</CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          <p>
            <span className="font-semibold text-4xl tracking-tight">€24</span>{" "}
            <span className="text-muted-foreground text-sm">a month</span>
          </p>
        </CardContent>
        <CardFooter>
          <FlipCardTrigger variant="outline">What it includes</FlipCardTrigger>
        </CardFooter>
      </FlipCardFront>
      <FlipCardBack>
        <CardHeader>
          <CardTitle render={<h4 />}>Team includes</CardTitle>
        </CardHeader>
        <CardContent className="flex-1">
          <ul className="flex flex-col gap-2 text-sm">
            {included.map((what) => (
              <li key={what} className="flex gap-2">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                {what}
              </li>
            ))}
          </ul>
        </CardContent>
        <CardFooter>
          <FlipCardTrigger variant="outline">Back to the price</FlipCardTrigger>
        </CardFooter>
      </FlipCardBack>
    </FlipCard>
  );
}
