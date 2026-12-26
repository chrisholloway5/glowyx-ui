import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Link,
  ScrollBox,
  StickyCard,
  StickyCards,
} from "glowyx-ui";

const letters = [
  {
    from: "Ada, March",
    lines: ["The roof is on. It rained the same evening, and not one drop came in."],
  },
  {
    from: "Ada, June",
    lines: [
      "You asked what a day looks like here. We begin at six, because the stone is cool then and can be held without gloves.",
      "At nine there is bread and cheese on the wall. The old mason tells the story of the bridge, and every time it has one arch more.",
      "Then we lay two rows, never three. The mortar needs the night, and so do we. In the afternoon we carry stones for the next day.",
      "On Sunday I walked down to the lake. From there you can see the house for the first time as other people will see it: small, crooked, and already a little as if it had always been there.",
      "Come in August. There will be a door by then, and somebody has to be the first to knock on it.",
    ],
  },
  {
    from: "Ada, August",
    lines: ["Somebody knocked. It was the postman, with your letter."],
  },
];

export default function StickyCardsMixed() {
  return (
    <ScrollBox
      axis="y"
      label="Letters from a building site"
      className="h-[28rem] w-full rounded-lg border border-border bg-background [--glowyx-sticky-top:0px]"
    >
      <StickyCards recede="shrink-dim" className="mx-auto w-full max-w-md px-4 pt-6 pb-32">
        {letters.map(({ from, lines }) => (
          <StickyCard key={from}>
            <Card>
              <CardHeader>
                <CardTitle render={<h4 />}>{from}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </CardContent>
              <CardFooter>
                <Link href="#answer">Answer</Link>
              </CardFooter>
            </Card>
          </StickyCard>
        ))}
      </StickyCards>
    </ScrollBox>
  );
}
