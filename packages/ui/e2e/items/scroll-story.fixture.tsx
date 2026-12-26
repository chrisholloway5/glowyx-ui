import {
  ScrollStory,
  type ScrollStoryProps,
  ScrollStoryStage,
  ScrollStoryStep,
  ScrollStorySteps,
} from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const heights = { a: 160, b: 24, c: 900, d: 60, e: 160 };
const names = Object.keys(heights) as (keyof typeof heights)[];
// Every link has a tabIndex, because Safari's Tab leaves out those without one.
const link: CSSProperties = { color: "inherit", font: "16px/24px Arial, sans-serif" };

declare global {
  interface Window {
    /** What onValueChange has been told. */
    told: string[];
  }
}
const tell = (value: string, details: { reason: string }) => {
  window.told ??= [];
  window.told.push(`${value} ${details.reason}`);
};

/** 300 px of page, then five steps of very different height with 200 between them, then more page. */
function Page({
  after = 900,
  words = "",
  ...props
}: ScrollStoryProps & { after?: number; words?: string }) {
  return (
    <>
      <p style={{ height: 300, margin: 0 }}>
        <a href="#before" tabIndex={0} style={link}>
          Before
        </a>
      </p>
      <ScrollStory
        onValueChange={tell}
        style={{ "--glowyx-scroll-story-gap": "200px" } as CSSProperties}
        {...props}
      >
        <ScrollStorySteps style={{ paddingBlock: 0, gap: 200 }}>
          {names.map((name) => (
            <ScrollStoryStep key={name} value={name} data-testid={`step-${name}`}>
              <div style={{ height: heights[name], boxSizing: "border-box" }}>
                <a href={`#${name}`} tabIndex={0} style={link}>
                  Port {name}
                </a>
                {words}
              </div>
            </ScrollStoryStep>
          ))}
        </ScrollStorySteps>
        <ScrollStoryStage data-testid="stage">
          {(value, index) => (
            <p data-picture="" style={{ height: 120, margin: 0 }}>
              {value} {index}
            </p>
          )}
        </ScrollStoryStage>
      </ScrollStory>
      <p style={{ height: after, margin: 0 }}>After</p>
    </>
  );
}

export const Beside = () => <Page />;
export const Sticky = () => <Page narrow="sticky" />;
export const LongWord = () => <Page words={"w".repeat(200)} />;
export const Behind = () => (
  <Page layout="behind" style={{ "--glowyx-scroll-story-height": "700px" } as CSSProperties} />
);
/** Nothing comes after it, so the last steps never reach the middle of the window. */
export const AtTheEnd = () => <Page after={0} />;

export function Held() {
  const [value, setValue] = useState("a");
  return (
    <>
      <div style={{ position: "fixed", insetInlineEnd: 0, insetBlockStart: 0, zIndex: 5 }}>
        <button type="button" onClick={() => setValue("d")}>
          To d
        </button>
        <button type="button" onClick={() => setValue("a")}>
          To a
        </button>
      </div>
      <Page
        value={value}
        onValueChange={(next, details) => {
          tell(next, details);
          setValue(next);
        }}
      />
    </>
  );
}
