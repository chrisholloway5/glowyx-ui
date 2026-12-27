import {
  CurtainReveal,
  CurtainRevealBack,
  CurtainRevealFront,
  Link,
  SamplePicture,
  ScrollBox,
} from "glowyx-ui";

export default function CurtainRevealFooter() {
  return (
    // A page needs no such box: the footer then waits at the lower edge of the window.
    <ScrollBox
      axis="y"
      label="A page with a footer below it"
      className="h-[28rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <CurtainReveal>
        <CurtainRevealFront>
          <article className="mx-auto flex max-w-xl flex-col gap-5 px-6 pt-10 pb-16">
            <h4 className="font-semibold text-3xl tracking-tight">A week on the island</h4>
            <p className="text-lg text-muted-foreground">Scroll down in this box.</p>
            <SamplePicture scene="harbour" label="" className="aspect-video w-full rounded-xl" />
            <p>
              There are no cars here. The post comes by boat, and the baker knows by Tuesday how you
              like your bread.
            </p>
            <p>
              On the third day nobody looks at the clock any more. On the fifth somebody asks
              whether the house with the green door is for sale.
            </p>
          </article>
        </CurtainRevealFront>
        <CurtainRevealBack
          render={<footer />}
          className="dark bg-background px-6 pt-12 pb-8 text-foreground"
        >
          <div className="mx-auto flex max-w-xl flex-col gap-8">
            <p className="text-balance font-semibold text-4xl tracking-tight sm:text-5xl">
              The last boat leaves at nine.
            </p>
            <p className="flex flex-wrap gap-x-6 gap-y-2">
              <Link href="#timetable">Timetable</Link>
              <Link href="#rooms">Rooms</Link>
              <Link href="#harbour">The harbour office</Link>
            </p>
          </div>
        </CurtainRevealBack>
      </CurtainReveal>
    </ScrollBox>
  );
}
