import { MessageAction, MessageActions, MessageVersions } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const answers = ["Short.", "A long one. ".repeat(120), "A middle one. ".repeat(40)];

function Turn({ style }: { style?: CSSProperties }) {
  const [index, setIndex] = useState(1);
  return (
    <div style={{ font: "16px/24px sans-serif", width: 400, ...style }}>
      <div style={{ height: 500 }}>Before</div>
      <p style={{ margin: 0 }}>{answers[index]}</p>
      <MessageActions data-glowyx-message-versions="">
        <MessageVersions count={3} index={index} onIndexChange={setIndex} />
        <MessageAction label="Share" />
      </MessageActions>
      <div style={{ height: 1500 }}>After</div>
    </div>
  );
}

export const Page = () => <Turn />;

/** As pages have it that glide to their headings. */
export const Smooth = () => (
  <>
    <style>{"html { scroll-behavior: smooth }"}</style>
    <Turn />
  </>
);

export const Box = () => <Turn style={{ height: 400, overflow: "auto" }} />;

export const Many = () => (
  <main style={{ padding: 40 }}>
    <MessageActions data-glowyx-message-versions="">
      <MessageVersions count={10} defaultIndex={7} />
    </MessageActions>
  </main>
);
