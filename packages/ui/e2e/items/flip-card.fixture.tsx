import {
  Button,
  CardContent,
  FlipCard,
  FlipCardBack,
  FlipCardFront,
  type FlipCardProps,
  FlipCardTrigger,
} from "glowyx-ui";
import { useState } from "react";

const long = "Knead it for ten minutes, let it rest in a warm place, and shape it. ".repeat(6);

const Bread = ({ back = long, ...props }: FlipCardProps & { back?: string }) => (
  <FlipCard {...props}>
    <FlipCardFront>
      <CardContent>
        <p>Bread for beginners</p>
        <a href="#front">Oven</a>
        <FlipCardTrigger>Show details</FlipCardTrigger>
      </CardContent>
    </FlipCardFront>
    <FlipCardBack>
      <CardContent>
        <p>{back}</p>
        <a href="#back">Flour</a>
        <FlipCardTrigger>Back to front</FlipCardTrigger>
      </CardContent>
    </FlipCardBack>
  </FlipCard>
);

const frame = { width: 280, padding: 20 };

export const Plain = () => (
  <main style={frame}>
    <Bread />
    <a href="#after">After</a>
  </main>
);

export const Front = () => (
  <main style={frame}>
    <Bread height="front" />
  </main>
);

export const Hover = () => (
  <main style={frame}>
    <Bread flipOn="hover" />
  </main>
);

export function Controlled() {
  const [flipped, setFlipped] = useState(false);
  return (
    <main style={frame}>
      <Bread flipped={flipped} onFlippedChange={setFlipped} axis="x" pressAnywhere />
      <Button onClick={() => setFlipped(!flipped)}>Turn all</Button>
    </main>
  );
}
