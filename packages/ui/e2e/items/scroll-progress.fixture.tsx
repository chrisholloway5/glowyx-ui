import { AppShell, AppShellBody, AppShellHeader, AppShellMain, ScrollProgress } from "glowyx-ui";
import { type CSSProperties, useRef, useState } from "react";

const tall = (height: number, style?: CSSProperties) => <div style={{ height, ...style }} />;

/** 3000.4px long: a page that ends between two pixels. */
export const Page = () => (
  <main>
    <ScrollProgress label="Read" />
    <p id="first" style={{ margin: 0, height: 22 }}>
      A page
    </p>
    {tall(2900.4)}
    <p style={{ margin: 0, height: 78 }}>The end</p>
  </main>
);

export const Short = () => (
  <main>
    <ScrollProgress label="Read" />
    {tall(200)}
  </main>
);

/** From 300 to 2300px, with comments below it. */
export function Article() {
  const article = useRef<HTMLElement>(null);
  return (
    <main>
      <ScrollProgress target={article} label="Read" />
      {tall(300)}
      <article ref={article}>{tall(2000)}</article>
      {tall(1500)}
    </main>
  );
}

export function Late() {
  const [come, setCome] = useState(false);
  return (
    <main>
      <ScrollProgress label="Read" />
      {tall(1600)}
      <button type="button" style={{ position: "fixed", top: 40 }} onClick={() => setCome(true)}>
        More
      </button>
      {come && tall(1600)}
    </main>
  );
}

export const RightToLeft = () => (
  <main dir="rtl">
    <ScrollProgress label="Read" />
    {tall(2600)}
  </main>
);

export function Sideways() {
  const ltr = useRef<HTMLDivElement>(null);
  const rtl = useRef<HTMLDivElement>(null);
  return (
    <>
      {[ltr, rtl].map((area, i) => (
        <section key={i === 0 ? "ltr" : "rtl"} dir={i === 0 ? "ltr" : "rtl"}>
          <ScrollProgress target={area} axis="x" edge="inline" label={i === 0 ? "Left" : "Right"} />
          <div ref={area} data-area={i} style={{ width: 300, overflowX: "auto" }}>
            <div style={{ width: 1301, height: 40 }} />
          </div>
        </section>
      ))}
    </>
  );
}

export function Steps() {
  const area = useRef<HTMLDivElement>(null);
  return (
    <>
      <ScrollProgress
        target={area}
        variant="steps"
        sections={["one", "two", "three"]}
        edge="inline"
        size="md"
        label="Read"
      />
      <div ref={area} data-area="0" style={{ height: 300, overflowY: "auto" }}>
        <h2 id="one" style={{ margin: 0, height: 900 }}>
          One
        </h2>
        <h2 id="two" style={{ margin: 0, height: 60 }}>
          Two
        </h2>
        <h2 id="three" style={{ margin: 0, height: 40 }}>
          Three
        </h2>
      </div>
    </>
  );
}

export const Ring = () => (
  <main>
    <div style={{ position: "fixed", top: 20, insetInlineStart: 20 }}>
      <ScrollProgress variant="ring" label="Read">
        <button type="button" style={{ width: 40, height: 40, borderRadius: 20 }}>
          Up
        </button>
      </ScrollProgress>
    </div>
    {tall(2600)}
  </main>
);

/** One under each header that sticks: the App Shell's, and one that holds the line itself. */
export const InAShell = () => (
  <AppShell>
    <AppShellHeader>
      <p>Post</p>
    </AppShellHeader>
    <AppShellBody>
      <AppShellMain>
        <ScrollProgress />
        {tall(2600)}
      </AppShellMain>
    </AppShellBody>
  </AppShell>
);
export const InAHeader = () => (
  <>
    <header style={{ position: "sticky", top: 0, zIndex: 5, background: "silver" }}>
      <p style={{ margin: 0, height: 50 }}>Post</p>
      <ScrollProgress />
    </header>
    {tall(2600)}
  </>
);
export const AtTheBottom = () => (
  <>
    <main>
      {tall(1500)}
      <ScrollProgress edge="bottom" />
    </main>
    <footer>{tall(1000)}</footer>
  </>
);
