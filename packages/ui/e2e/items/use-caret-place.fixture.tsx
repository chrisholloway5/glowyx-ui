// Real letters in real lines, of which jsdom has none.
import { type ReactNode, StrictMode, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { type UseCaretPlaceReturn, useCaretPlace } from "../../src/hooks/use-caret-place.js";

const places: Record<string, UseCaretPlaceReturn> = {};
Object.assign(window, {
  place: (name: string, at?: number) => {
    const { left = 0, top = 0, width = 0, height = 0 } = places[name]?.getRect(at) ?? {};
    return { left, top, width, height, isNull: places[name]?.getRect(at) === null };
  },
  anchor: (name: string) => places[name]?.anchor.getBoundingClientRect().toJSON(),
});

const long =
  "A long letter to the harbour master, whose\twords go over many lines.\n\nIt has empty ones, and incomprehensibilities that no line can hold together, " +
  "and then it goes on about the weather, the tides and the boats until nobody listens.\n";

const text = { font: "15px/1.4 Arial, sans-serif", padding: "7px 13px", border: "3px solid" };

function Field({
  name,
  value,
  ...props
}: {
  name: string;
  value: string;
  dir?: string;
  wrap?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const place = useCaretPlace(ref);
  useEffect(() => {
    places[name] = place;
  });
  return (
    <textarea
      ref={ref}
      aria-label={name}
      {...props}
      defaultValue={value}
      style={{ ...text, width: 210.4, height: 120, boxSizing: "border-box", display: "block" }}
    />
  );
}

function Line({ name }: { name: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const place = useCaretPlace(ref);
  useEffect(() => {
    places[name] = place;
  });
  return (
    <input
      ref={ref}
      aria-label={name}
      defaultValue="harbour.master.of.the.northern.islands@example.com"
      style={{ ...text, width: 180, height: 44, display: "block", letterSpacing: 1 }}
    />
  );
}

function Editor() {
  const ref = useRef<HTMLDivElement>(null);
  const place = useCaretPlace(ref);
  useEffect(() => {
    places.editor = place;
  });
  return (
    // biome-ignore lint/a11y/useSemanticElements: an editor is what is tested.
    <div
      ref={ref}
      role="textbox"
      tabIndex={0}
      aria-label="editor"
      contentEditable
      suppressContentEditableWarning
      style={{ ...text, width: 200 }}
    >
      <p style={{ margin: 0 }}>One line</p>
      <p style={{ margin: 0 }}>
        <br />
      </p>
      <p style={{ margin: 0 }}>Three</p>
    </div>
  );
}

/** Names of people, which aren't text, and lines that are parted by a sign and not by an element. */
function Mentions({ name, children }: { name: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const place = useCaretPlace(ref);
  useEffect(() => {
    places[name] = place;
  });
  const person = (
    <span contentEditable={false} style={{ padding: "0 9px", background: "#ddd" }}>
      Ada
    </span>
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: an editor is what is tested.
    <div
      ref={ref}
      role="textbox"
      tabIndex={0}
      aria-label={name}
      contentEditable
      suppressContentEditableWarning
      style={{ ...text, width: 200, whiteSpace: "pre-wrap" }}
    >
      {children ?? <>For {person}</>}
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <div style={{ padding: "60px 30px", display: "grid", gap: 20, justifyItems: "start" }}>
        <Field name="letter" value={long} />
        <div style={{ transform: "scale(1.5)", transformOrigin: "0 0", marginBottom: 80 }}>
          <Field name="large" value={long} />
        </div>
        <Field
          name="hebrew"
          dir="rtl"
          value={"שלום לכל האנשים בנמל, הספינות יוצאות היום.\nמחר יבוא גשם"}
        />
        <Field name="code" wrap="off" value={"const all = [1, 2, 3, 4];\n\tnext();\n"} />
        <Field name="auto" dir="auto" value={"One line first\nשלום לכל האנשים"} />
        <Field name="mixed" dir="rtl" value={"Ready? שלום עולם"} />
        <Line name="line" />
        <Editor />
        <Mentions name="people" />
        <Mentions name="plain">{"a\n\nbc\n\n"}</Mentions>
        <Mentions name="break">
          {"a\n"}
          <br />
        </Mentions>
      </div>
    </StrictMode>,
  );
}
