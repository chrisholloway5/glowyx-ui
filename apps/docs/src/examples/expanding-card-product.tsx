import {
  Button,
  CardContent,
  CardTitle,
  ExpandingCard,
  ExpandingCardClose,
  ExpandingCardContent,
  ExpandingCardPreview,
  ExpandingCardShared,
  ExpandingCardTitle,
  ExpandingCardTrigger,
  Link,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/jug.jpg". */
const jug = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 700" width="700" height="700"><path fill="#e9e2d6" d="M0 0h700v700H0z"/><path fill="#d8cdbb" d="M0 500h700v200H0z"/><ellipse cx="350" cy="575" rx="190" ry="26" fill="#bfb29c"/><path fill="none" stroke="#3f6f78" stroke-width="34" d="M470 260c110-20 130 170-10 190"/><path fill="#4f858f" d="M250 170h190l-14 70c60 40 84 100 84 170 0 90-60 160-165 160S180 500 180 410c0-70 24-130 84-170z"/><path fill="#3f6f78" d="M250 170h190l-6 30H256z"/><path fill="#4f858f" d="M250 170l-60-14 34 60z"/><path fill="#7fb0b6" opacity=".6" d="M232 330c10-40 30-60 50-70-20 50-26 120-10 200-40-30-50-80-40-130z"/></svg>',
)}`;

export default function ExpandingCardProduct() {
  return (
    <ExpandingCard size="lg">
      <ExpandingCardPreview className="w-full max-w-64 gap-4 pt-0 pb-4">
        <ExpandingCardShared name="picture" className="aspect-square">
          <img src={jug} alt="" />
        </ExpandingCardShared>
        <CardContent className="flex flex-wrap items-baseline justify-between gap-x-3 px-4">
          <CardTitle render={<h4 />} className="text-base">
            <ExpandingCardTrigger>Water jug, 1.4 litres</ExpandingCardTrigger>
          </CardTitle>
          <span className="tabular-nums">€46</span>
          <Link href="#pottery" className="py-1 text-sm">
            All from this pottery
          </Link>
        </CardContent>
      </ExpandingCardPreview>
      <ExpandingCardContent>
        <ExpandingCardClose />
        <div className="grid sm:grid-cols-2">
          <ExpandingCardShared name="picture" className="aspect-square sm:h-full">
            <img src={jug} alt="A round teal stoneware jug with a wide handle" />
          </ExpandingCardShared>
          <div className="flex flex-col gap-4 p-6 sm:p-8 sm:pt-16">
            <ExpandingCardTitle>Water jug, 1.4 litres</ExpandingCardTitle>
            <p className="text-xl tabular-nums">€46</p>
            <p className="text-muted-foreground">
              Thrown by hand in stoneware, so no two are quite the same height. Safe in the
              dishwasher and in the oven.
            </p>
            <div className="mt-auto flex flex-wrap gap-3 pt-4">
              <Button>Add to basket</Button>
              <ExpandingCardClose render={<Button variant="ghost" />}>
                Keep looking
              </ExpandingCardClose>
            </div>
          </div>
        </div>
      </ExpandingCardContent>
    </ExpandingCard>
  );
}
