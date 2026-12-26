import { PreviewList, PreviewListItem, type PreviewListProps } from "glowyx-ui";
import { useState } from "react";

const colours = ["#b91c1c", "#1d4ed8", "#15803d", "#a16207", "#7e22ce", "#0f766e", "#be185d"];

function Rows({
  count = 7,
  before = 40,
  after = 1200,
  ...props
}: PreviewListProps & { count?: number; before?: number; after?: number }) {
  const [followed, setFollowed] = useState("");
  return (
    <main style={{ padding: "0 40px" }}>
      <div style={{ height: before }} />
      <PreviewList aria-label="Work" {...props}>
        {Array.from({ length: count }, (_, at) => (
          <PreviewListItem
            // biome-ignore lint/suspicious/noArrayIndexKey: the rows never change their order.
            key={at}
            href={`#row-${at}`}
            onClick={() => setFollowed(`${at}`)}
            preview={
              <div
                data-picture={at}
                style={{ boxSizing: "border-box", height: "100%", background: colours[at % 7] }}
              />
            }
          >
            Work {at} <span style={{ boxSizing: "border-box" }}>202{at % 10}</span>
          </PreviewListItem>
        ))}
      </PreviewList>
      <output>{followed}</output>
      <div style={{ height: after }} />
    </main>
  );
}

export const Plain = () => <Rows />;
export const Side = () => <Rows place="side" count={16} />;
export const Row = () => <Rows place="row" />;
/** In a box that would cut the frame off, and that moves what is fixed in it. */
export const Boxed = () => (
  <div style={{ height: 420, overflow: "hidden", transform: "translate(30px, 20px)" }}>
    <Rows />
  </div>
);
/** Its pictures never come. */
export const Slow = () => (
  <main style={{ padding: 40 }}>
    <PreviewList aria-label="Work">
      <PreviewListItem
        href="#a"
        preview={
          <div
            data-picture="0"
            style={{ boxSizing: "border-box", height: "100%", background: colours[0] }}
          />
        }
      >
        There
      </PreviewListItem>
      <PreviewListItem href="#b" preview={<img src="/never.png" alt="" />}>
        Slow
      </PreviewListItem>
    </PreviewList>
  </main>
);
