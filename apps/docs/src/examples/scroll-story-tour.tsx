"use client";

import {
  Badge,
  Link,
  Progress,
  ScrollBox,
  ScrollStory,
  ScrollStoryStage,
  ScrollStoryStep,
  ScrollStorySteps,
} from "glowyx-ui";

const steps = [
  {
    value: "ask",
    title: "Somebody asks for a boat",
    text: "They write where they want to go and how many they are. No account, no form with twenty fields.",
    state: "Asked",
    done: 10,
    line: "Four people, Saturday, to the bird island",
  },
  {
    value: "match",
    title: "Three skippers get the message",
    text: "Those who are free that day, know the way and have room. The others aren't disturbed.",
    state: "3 offers",
    done: 40,
    line: "Ada can at 9:00, Jonas at 10:30, Mei at 11:00",
  },
  {
    value: "agree",
    title: "One of them is taken",
    text: "Both sides see the price before they agree. It doesn't change on the pier.",
    state: "Agreed",
    done: 70,
    line: "With Ada at 9:00, €120 for all four",
  },
  {
    value: "sail",
    title: "They sail",
    text: "If the wind is too strong, both hear of it the evening before.",
    link: { href: "#wind", label: "What counts as too strong" },
    state: "On the water",
    done: 100,
    line: "Left at 9:04, back at about 13:00",
  },
];

export default function ScrollStoryTour() {
  return (
    <ScrollBox
      axis="y"
      label="How a boat is found"
      className="h-[28rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <ScrollStory className="px-6 py-10 [--glowyx-scroll-story-gap:14rem]">
        <ScrollStorySteps>
          {steps.map(({ value, title, text, link }) => (
            <ScrollStoryStep key={value} value={value}>
              <h3 className="font-semibold text-xl tracking-tight">{title}</h3>
              <p className="mt-2">{text}</p>
              {link && (
                <p className="mt-2">
                  <Link href={link.href}>{link.label}</Link>
                </p>
              )}
            </ScrollStoryStep>
          ))}
        </ScrollStorySteps>
        <ScrollStoryStage>
          {(_, index) => {
            const step = steps[index] ?? steps[0];
            return (
              <div className="grid gap-4 p-6">
                <p className="flex items-center justify-between gap-4">
                  <span className="font-medium">To the bird island</span>
                  <Badge variant="secondary">{step?.state}</Badge>
                </p>
                <Progress value={step?.done ?? 0} aria-label="How far it is" />
                <p className="text-muted-foreground">{step?.line}</p>
              </div>
            );
          }}
        </ScrollStoryStage>
      </ScrollStory>
    </ScrollBox>
  );
}
