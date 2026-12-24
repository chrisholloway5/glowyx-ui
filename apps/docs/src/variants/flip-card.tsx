import {
  CardContent,
  CardHeader,
  CardTitle,
  FlipCard,
  FlipCardBack,
  FlipCardFront,
  FlipCardTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type flipCard from "../content/items/flip-card.ts";

export default function FlipCardVariant({ height, side }: CombinationOf<typeof flipCard>) {
  return (
    <FlipCard height={height} defaultFlipped={side === "back"} className="w-60">
      <FlipCardFront>
        <CardHeader>
          <CardTitle>Bread for beginners</CardTitle>
        </CardHeader>
        <CardContent>
          <FlipCardTrigger variant="outline" size="sm">
            What you need
          </FlipCardTrigger>
        </CardContent>
      </FlipCardFront>
      <FlipCardBack>
        <CardContent className="flex flex-col items-start gap-3 text-sm">
          <FlipCardTrigger variant="outline" size="sm">
            Back to the front
          </FlipCardTrigger>
          <p>500 g of flour, 350 g of water, 10 g of salt and a spoon of yeast.</p>
          <p>A large bowl, a cloth and a warm place for two hours.</p>
        </CardContent>
      </FlipCardBack>
    </FlipCard>
  );
}
