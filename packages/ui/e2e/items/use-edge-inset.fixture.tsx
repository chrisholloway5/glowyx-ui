import { Toaster, toast, useEdgeInset } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useState } from "react";

const bar = (edge: "top" | "bottom"): CSSProperties => ({
  position: "fixed",
  insetInline: 0,
  [edge]: "var(--glowyx-inset-before, 0px)",
  background: "Canvas",
});

function Bar({
  name,
  edge,
  children,
}: {
  name: string;
  edge: "top" | "bottom";
  children: ReactNode;
}) {
  const ref = useEdgeInset(edge);
  return (
    <section ref={ref} aria-label={name} style={bar(edge)}>
      {children}
    </section>
  );
}

const paragraph = <p style={{ height: 90 }}>The ferry leaves from the north pier.</p>;

/** More controls than a screen holds, between two bars at the bottom and one at the top. */
export function LongPage() {
  return (
    <>
      <Bar name="Head" edge="top">
        {paragraph}
      </Bar>
      <main style={{ paddingBlock: 200 }}>
        {Array.from({ length: 30 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they never change places.
          <input key={i} aria-label={`Field ${i + 1}`} style={{ display: "block", margin: 20 }} />
        ))}
      </main>
      <Bar name="Cookies" edge="bottom">
        We count visits with one cookie, which holds no name, no address and nothing else about you.
      </Bar>
      <Bar name="Save" edge="bottom">
        {paragraph}
      </Bar>
    </>
  );
}

/** A bar that comes and goes, and a toast that has to stay above it. */
export function WithToast() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}>
        Bar
      </button>
      <button type="button" onClick={() => toast("Address saved", { duration: 60_000 })}>
        Toast
      </button>
      {open ? (
        <Bar name="Save" edge="bottom">
          {paragraph}
        </Bar>
      ) : null}
      <Toaster style={{ bottom: "calc(var(--glowyx-inset-bottom, 0px) + 1.5rem)" }} />
    </>
  );
}
