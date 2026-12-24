import { Button, SplitLayout, SplitLayoutAside, SplitLayoutMain } from "glowyx-ui";

export default function SplitLayoutHalves() {
  return (
    <SplitLayout equal align="center" stackBelow="sm" className="max-w-4xl">
      <SplitLayoutMain>
        <h3 className="font-semibold text-3xl">Bread that takes its time</h3>
        <p className="mt-3 text-muted-foreground leading-7">
          We start the dough in the afternoon and bake it at four in the morning. In between it does
          the work, and we sleep.
        </p>
        <Button className="mt-5">See what is in the oven</Button>
      </SplitLayoutMain>
      {/* It belongs to the text, so it is no landmark of its own. */}
      <SplitLayoutAside render={<div />}>
        {/* Stands for a photo: <img src="…" alt="…" className="w-full rounded-xl" /> */}
        <div
          role="img"
          aria-label="Loaves on a wooden shelf"
          className="aspect-4/3 rounded-xl bg-linear-to-br from-chart-1/30 to-chart-3/50"
        />
      </SplitLayoutAside>
    </SplitLayout>
  );
}
