import { ScrollBox, StickyCard, StickyCards } from "glowyx-ui";

const steps = [
  {
    title: "Mix",
    text: "Flour, water, salt and a spoon of last week's dough. It only has to come together, so a minute is enough.",
  },
  {
    title: "Wait",
    text: "Leave it on the shelf overnight. By the morning it has doubled, and it smells of apples.",
  },
  {
    title: "Fold",
    text: "Pull each side over the middle, turn it over and let it rest while the oven heats.",
  },
  {
    title: "Bake",
    text: "Forty minutes in a closed pot, ten without the lid. Knock on it: it is done when it sounds hollow.",
  },
];

export default function StickyCardsSteps() {
  return (
    <ScrollBox
      axis="y"
      label="Bread in four steps"
      className="h-[28rem] w-full rounded-lg border border-border bg-background [--glowyx-sticky-top:0px]"
    >
      <StickyCards
        render={<ol />}
        recede="none"
        // As high as a title, which then stays in sight, also with larger text.
        className="mx-auto w-full max-w-md px-4 pt-6 pb-24 [--glowyx-sticky-cards-peek:3.5rem]"
      >
        {steps.map(({ title, text }, i) => (
          <StickyCard key={title}>
            <section className="flex min-h-56 flex-col rounded-xl border border-border bg-card px-5 text-card-foreground">
              <h4 className="flex h-14 items-center gap-3 font-semibold">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm tabular-nums">
                  {i + 1}
                </span>
                {title}
              </h4>
              <p className="pt-2 pb-6 text-lg leading-relaxed">{text}</p>
            </section>
          </StickyCard>
        ))}
      </StickyCards>
    </ScrollBox>
  );
}
