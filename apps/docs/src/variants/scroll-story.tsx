import {
  SamplePicture,
  ScrollStory,
  ScrollStoryStage,
  ScrollStoryStep,
  ScrollStorySteps,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type scrollStory from "../content/items/scroll-story.ts";

export default function ScrollStoryVariant(props: CombinationOf<typeof scrollStory>) {
  return (
    <ScrollStory
      {...props}
      className="w-64 [--glowyx-scroll-story-gap:2rem] [--glowyx-scroll-story-height:24rem]"
    >
      <ScrollStoryStage>
        <SamplePicture scene="harbour" className="size-full" />
      </ScrollStoryStage>
      <ScrollStorySteps>
        <ScrollStoryStep value="dawn">The first boats come in at five.</ScrollStoryStep>
        <ScrollStoryStep value="noon">At noon the fish is on the table.</ScrollStoryStep>
      </ScrollStorySteps>
    </ScrollStory>
  );
}
