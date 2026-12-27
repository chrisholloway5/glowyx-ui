"use client";

import {
  SamplePicture,
  ScrollBox,
  ScrollStory,
  ScrollStoryStage,
  ScrollStoryStep,
  ScrollStorySteps,
} from "glowyx-ui";

const steps = [
  {
    scene: "harbour",
    title: "Five in the morning",
    text: "The first boats come in, and the ice is brought down in carts.",
  },
  {
    scene: "street",
    title: "Seven",
    text: "The fish is on its way up the hill, and the bakery has been open for an hour.",
  },
  {
    scene: "table",
    title: "Noon",
    text: "What was in the sea at dawn is on the table. The menu is written when the boats are in.",
  },
] as const;

export default function ScrollStoryBehind() {
  return (
    <ScrollBox
      axis="y"
      label="A morning at the harbour"
      className="h-[28rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <ScrollStory
        layout="behind"
        className="[--glowyx-scroll-story-gap:20rem] [--glowyx-scroll-story-height:28rem]"
      >
        <ScrollStoryStage>
          {/* Each picture lies on those before it and fades in over them. */}
          {(_, index) =>
            steps.map(({ scene }, i) => (
              <SamplePicture
                key={scene}
                scene={scene}
                label=""
                className={`absolute inset-0 size-full transition-opacity duration-500 motion-reduce:transition-none ${i <= index ? "opacity-100" : "opacity-0"}`}
              />
            ))
          }
        </ScrollStoryStage>
        <ScrollStorySteps>
          {steps.map(({ scene, title, text }) => (
            <ScrollStoryStep key={scene} value={scene}>
              <h3 className="font-semibold text-xl tracking-tight">{title}</h3>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </ScrollStoryStep>
          ))}
        </ScrollStorySteps>
      </ScrollStory>
    </ScrollBox>
  );
}
