import { TabsContent, TabsList, TabsSync, TabsTrigger } from "glowyx-ui";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

const heights = { React: 100, Vue: 620, Svelte: 40 };
const names = Object.keys(heights) as (keyof typeof heights)[];

function Row({ name, wrapped = false }: { name: string; wrapped?: boolean }) {
  const panels = names.map((value) => (
    <TabsContent key={value} value={value}>
      <div style={{ height: heights[value], background: "var(--muted)" }}>{`${name} ${value}`}</div>
    </TabsContent>
  ));
  return (
    <TabsSync syncKey="framework" values={names}>
      <TabsList aria-label={name}>
        {names.map((value) => (
          <TabsTrigger key={value} value={value}>
            {value}
          </TabsTrigger>
        ))}
      </TabsList>
      {wrapped ? <div>{panels}</div> : panels}
    </TabsSync>
  );
}

const Gap = ({ height }: { height: number }) => <div style={{ height }} />;

export const Page = () => (
  <main data-glowyx-tabs-sync="">
    <Gap height={900} />
    <Row name="Install" />
    <Row name="Write" />
    <Gap height={60} />
    <Row name="Test" />
    <Gap height={1500} />
  </main>
);

/** The panels stand in a box of the app's own. */
export const Wrapped = () => (
  <main data-glowyx-tabs-sync="">
    <Gap height={900} />
    <Row name="Install" wrapped />
    <Row name="Write" wrapped />
    <Gap height={60} />
    <Row name="Test" wrapped />
    <Gap height={1500} />
  </main>
);

/** One set above a pane that scrolls, and the others in it. */
export const Pane = () => (
  <main data-glowyx-tabs-sync="">
    <Gap height={900} />
    <Row name="Install" />
    <div data-pane="" style={{ height: 400, overflowY: "auto", border: "1px solid" }}>
      <Gap height={500} />
      <Row name="Write" />
      <Gap height={60} />
      <Row name="Test" />
      <Gap height={900} />
    </div>
    <Gap height={1500} />
  </main>
);

/** A page whose sets are drawn by several roots, as islands in a static page. */
export const Islands = () => {
  const island = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A box of its own each time, as StrictMode runs this twice.
    const box = island.current?.appendChild(document.createElement("div"));
    if (!box) return;
    const root = createRoot(box);
    root.render(
      <>
        <Row name="Install" />
        <Row name="Write" />
      </>,
    );
    return () => {
      box.remove();
      setTimeout(() => root.unmount());
    };
  }, []);
  return (
    <main data-glowyx-tabs-sync="">
      <Gap height={900} />
      <div ref={island} />
      <Gap height={60} />
      <Row name="Test" />
      <Gap height={1500} />
    </main>
  );
};
