import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  Link,
  LinkArea,
  LinkOverlay,
} from "glowyx-ui";

export default function LinkOverlayCard() {
  return (
    <LinkArea lift render={<Card render={<article />} />} className="max-w-sm">
      <CardHeader>
        <h3 className="font-semibold text-lg leading-snug">
          <LinkOverlay href="#sourdough" variant="quiet" tone="default">
            What a sourdough starter needs in winter
          </LinkOverlay>
        </h3>
        <CardDescription>
          A cold kitchen slows it down. Three ways to keep it warm, and one that ruins it.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-x-4 text-sm">
        <span className="me-auto text-muted-foreground">6 minutes</span>
        <Link href="#bread" standalone>
          Bread
        </Link>
        <Link href="#winter" standalone>
          Winter
        </Link>
      </CardContent>
    </LinkArea>
  );
}
