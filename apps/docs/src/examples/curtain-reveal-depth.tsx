import {
  Button,
  CurtainReveal,
  CurtainRevealBack,
  CurtainRevealFront,
  SamplePicture,
  ScrollBox,
} from "glowyx-ui";

export default function CurtainRevealDepth() {
  return (
    <ScrollBox
      axis="y"
      label="A page that ends with a picture"
      className="h-[28rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <CurtainReveal depth edge="shadow">
        <CurtainRevealFront>
          <article className="mx-auto flex max-w-xl flex-col gap-5 px-6 pt-10 pb-16 text-lg">
            <h4 className="font-semibold text-3xl tracking-tight">How we make a table</h4>
            <p className="text-muted-foreground">Scroll down in this box.</p>
            <p>We begin with the floor it will stand on. Few of them are level.</p>
            <p>
              Then we look for the tree. An oak that grew in the wind has a grain that no saw can
              follow, and that is the one we take.
            </p>
            <p>The top lies in the yard for two summers. After that it stays as it is.</p>
            <p>You get the offcuts too. They make good spoons.</p>
          </article>
        </CurtainRevealFront>
        <CurtainRevealBack className="flex flex-col items-center gap-6 bg-muted px-6 py-10 text-center">
          <SamplePicture scene="workshop" label="" className="h-36 w-64 max-w-full rounded-xl" />
          <p className="text-balance font-semibold text-3xl tracking-tight">
            Come and see the workshop.
          </p>
          <Button>Choose a day</Button>
        </CurtainRevealBack>
      </CurtainReveal>
    </ScrollBox>
  );
}
