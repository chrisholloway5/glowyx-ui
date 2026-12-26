import { StickyCard, StickyCards, type StickyCardsProps } from "glowyx-ui";
import type { CSSProperties } from "react";

const panel: CSSProperties = {
  boxSizing: "border-box",
  padding: 24,
  border: "1px solid var(--border)",
  borderRadius: 16,
  background: "var(--card)",
  color: "var(--card-foreground)",
  font: "16px/24px Arial, sans-serif",
};

function Page({
  heights,
  before = 300,
  after = 1500,
  ...props
}: StickyCardsProps & { heights: readonly number[]; before?: number; after?: number }) {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "0 16px" }}>
      <div style={{ height: before }} />
      <StickyCards {...props}>
        {heights.map((height, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a list that never changes
          <StickyCard key={i}>
            <article style={{ ...panel, minHeight: height }}>
              <button type="button" style={{ color: "inherit" }}>{`First ${i + 1}`}</button>
              {height > 700 &&
                Array.from({ length: Math.floor((height - 120) / 48) }, (_, line) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a list that never changes
                  <p key={line} style={{ margin: "24px 0 0" }}>{`Line ${line + 1}`}</p>
                ))}
              <button type="button" style={{ color: "inherit" }}>{`Last ${i + 1}`}</button>
            </article>
          </StickyCard>
        ))}
      </StickyCards>
      <div style={{ height: after }} />
    </main>
  );
}

export const Equal = () => <Page heights={[320, 320, 320, 320]} />;
export const Dim = () => <Page heights={[320, 320, 320, 320, 320, 320]} recede="shrink-dim" />;
export const Mixed = () => <Page heights={[480, 200, 1400, 240, 360, 160]} />;
