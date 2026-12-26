import { SamplePicture, ScrollBox, ScrollStage } from "glowyx-ui";

export default function ScrollStagePicture() {
  return (
    <ScrollBox
      axis="y"
      label="A house in the hills"
      className="h-120 w-full rounded-lg border border-border bg-background"
    >
      <div className="mx-auto max-w-lg px-6">
        <p className="pt-12 pb-10 text-lg">
          The house stands on its own, two hours on foot from the last bus stop.
        </p>
        {/* The words keep their margin, and the picture grows over it to both edges. */}
        <ScrollStage from="small" bleed start="load">
          <SamplePicture scene="hills" className="aspect-video h-auto" />
        </ScrollStage>
        <p className="pt-10 pb-48 text-lg">
          There is wood by the door and water in the well. Bring everything else.
        </p>
      </div>
    </ScrollBox>
  );
}
