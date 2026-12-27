import { ScrollBox, SidewaysScroll, SidewaysScrollItem } from "glowyx-ui";

export default function SidewaysScrollSentence() {
  return (
    <ScrollBox
      axis="y"
      label="A sentence that goes by"
      className="h-[32rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <p className="px-6 pt-10 pb-48 text-muted-foreground">Scroll down in this box.</p>
      <SidewaysScroll
        label="What we believe"
        minWidth={560}
        pace={1.5}
        progress={false}
        className="px-6 [--glowyx-sideways-scroll-bleed:1.5rem]"
      >
        <SidewaysScrollItem className="max-w-none">
          <p className="whitespace-nowrap font-semibold text-7xl leading-tight tracking-tight sm:text-8xl sm:leading-tight">
            Nothing that floats is ever really finished.
          </p>
        </SidewaysScrollItem>
      </SidewaysScroll>
      <p className="px-6 pt-48 pb-10 text-muted-foreground">
        So we give twelve years on every hull.
      </p>
    </ScrollBox>
  );
}
