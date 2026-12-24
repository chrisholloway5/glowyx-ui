import { CardContent, FlipCard, FlipCardBack, FlipCardFront, FlipCardTrigger } from "glowyx-ui";

export default function FlipCardPhoto() {
  return (
    <FlipCard flipOn="hover" height="front" className="w-full max-w-xs">
      <FlipCardFront className="gap-0 py-0">
        <svg
          role="img"
          aria-label="A bay between hills at sunset"
          viewBox="0 0 320 240"
          className="w-full rounded-t-[inherit]"
        >
          <rect width="320" height="240" className="fill-chart-2/25" />
          <circle cx="212" cy="96" r="30" className="fill-amber-400" />
          <path d="M0 130 62 84l58 40 44-22 60 38 40-18 56 34v90H0Z" className="fill-chart-1/50" />
          <path d="M0 176q80-22 160 0t160-8v72H0Z" className="fill-chart-1" />
        </svg>
        <div className="p-3">
          <FlipCardTrigger variant="ghost" size="sm">
            About this picture
          </FlipCardTrigger>
        </div>
      </FlipCardFront>
      <FlipCardBack className="gap-3">
        <CardContent className="flex flex-1 flex-col justify-between gap-3 text-sm">
          <div className="flex flex-col gap-3">
            <p className="font-medium">The bay, an evening in May</p>
            <p>
              Drawn from the pier. The hills on the far side are three kilometres away and still
              look close.
            </p>
            <p className="text-muted-foreground">Ink on paper, 32 by 24 cm</p>
          </div>
          <FlipCardTrigger variant="ghost" size="sm" className="self-start">
            Back to the picture
          </FlipCardTrigger>
        </CardContent>
      </FlipCardBack>
    </FlipCard>
  );
}
