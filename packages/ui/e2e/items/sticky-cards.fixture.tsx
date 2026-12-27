import { StickyCard, StickyCards, type StickyCardsProps } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useState } from "react";

const panel: CSSProperties = {
  boxSizing: "border-box",
  padding: 24,
  border: "1px solid var(--border)",
  borderRadius: 16,
  background: "var(--card)",
  color: "var(--card-foreground)",
  font: "16px/24px Arial, sans-serif",
};

const Button = ({ children, onClick }: { children: string; onClick?: () => void }) => (
  <button type="button" style={{ color: "inherit", font: "inherit" }} onClick={onClick}>
    {children}
  </button>
);

/** Cards of these heights, each with a button at its beginning and one at its end. */
const Pile = ({ heights, ...props }: StickyCardsProps & { heights: readonly number[] }) => (
  <StickyCards {...props}>
    {heights.map((height, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: they are only added at the end
      <StickyCard key={i}>
        <article
          style={{
            ...panel,
            minHeight: height,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <Button>{`First ${i + 1}`}</Button>
          {height > 700 &&
            Array.from({ length: Math.floor((height - 120) / 48) }, (_, line) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a list that never changes
              <p key={line} style={{ margin: 0 }}>{`Line ${line + 1}`}</p>
            ))}
          <Button>{`Last ${i + 1}`}</Button>
        </article>
      </StickyCard>
    ))}
  </StickyCards>
);

/** The list begins 300 px below the top of the page. */
const Page = ({ children }: { children: ReactNode }) => (
  <main style={{ maxWidth: 640, margin: "0 auto", padding: "0 16px" }}>
    <div style={{ height: 300 }} />
    {children}
    <Button>After them</Button>
    <div style={{ height: 1500 }} />
  </main>
);

export const Equal = () => (
  <Page>
    <Pile heights={[320, 320, 320, 320]} />
  </Page>
);

export const Dim = () => (
  <Page>
    <Pile heights={[320, 320, 320, 320]} recede="shrink-dim" />
  </Page>
);

export const Mixed = () => (
  <Page>
    <Pile heights={[480, 200, 1400, 240, 360, 160]} />
  </Page>
);

/** One higher than the window after the other, and one at the end. */
export const High = () => (
  <Page>
    <Pile heights={[1100, 240, 900, 1200]} recede="shrink-dim" />
  </Page>
);

export const Thirty = () => (
  <Page>
    <Pile heights={Array.from({ length: 30 }, () => 320)} />
  </Page>
);

export function Grows() {
  const [heights, setHeights] = useState([320, 320]);
  return (
    <Page>
      <Pile heights={heights} />
      <div style={{ position: "fixed", bottom: 0, left: 0 }}>
        <Button onClick={() => setHeights([...heights, 320])}>Add a card</Button>
        <Button onClick={() => setHeights(heights.map((height) => height + 100))}>
          Make them higher
        </Button>
      </div>
    </Page>
  );
}

/** The second one just fits below the top of the window, and no longer below a bar. */
export const Snug = () => (
  <Page>
    <Pile heights={[320, 700, 200]} />
  </Page>
);

/** Other things stand in the list too: a heading at its beginning, and a word between two cards. */
export const Between = () => (
  <Page>
    <StickyCards render={<div />} recede="shrink">
      <h2 style={{ height: 200, margin: "0 0 20px" }}>What we do</h2>
      <StickyCard render={<div />}>
        <article style={{ ...panel, height: 480 }}>One</article>
      </StickyCard>
      <StickyCard render={<div />}>
        <article style={{ ...panel, height: 320 }}>Two</article>
      </StickyCard>
      <p style={{ height: 100, margin: 0 }}>And one more</p>
      <span style={{ position: "absolute", height: 300 }} />
      <StickyCard render={<div />}>
        <article style={{ ...panel, height: 200 }}>Three</article>
      </StickyCard>
    </StickyCards>
  </Page>
);

/** In a box that scrolls and has a padding. The window is higher than the page. */
export const Boxed = () => (
  <main>
    <section
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls takes the focus
      tabIndex={0}
      aria-label="Box"
      style={{ height: 500, overflowY: "auto", padding: "20px 16px", position: "relative" }}
    >
      <Pile heights={[240, 240, 240]} />
      <div style={{ height: 500 }} />
    </section>
  </main>
);

/** What hides what doesn't fit holds the cards for itself, and never scrolls. */
export const Hidden = () => (
  <Page>
    <div style={{ overflow: "hidden" }}>
      <Pile heights={[320, 320]} />
    </div>
  </Page>
);
