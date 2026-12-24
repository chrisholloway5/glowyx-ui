import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  LikeButton,
  LinkArea,
  LinkOverlay,
} from "glowyx-ui";

export default function LikeButtonOnACard() {
  return (
    <LinkArea lift render={<Card render={<article />} />} className="w-full max-w-sm">
      <CardHeader>
        <h3 className="font-semibold text-lg leading-snug">
          <LinkOverlay href="#plum-cake" variant="quiet" tone="default">
            Plum cake with a crust of oats
          </LinkOverlay>
        </h3>
        <CardDescription>
          Late plums, brown butter and an hour in the oven. It is better on the second day.
        </CardDescription>
      </CardHeader>
      <CardFooter className="justify-between text-muted-foreground text-sm">
        <span>70 minutes</span>
        <span className="-me-2 flex items-center gap-1">
          <LikeButton size="sm" label="Like the plum cake" defaultCount={1_284} />
          <LikeButton size="sm" icon="bookmark" label="Save the plum cake" />
        </span>
      </CardFooter>
    </LinkArea>
  );
}
