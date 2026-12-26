// The same list in boxes of several widths, in one wide window.
import {
  DescriptionItem,
  DescriptionList,
  type DescriptionListProps,
  DescriptionTerm,
  DescriptionValue,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const word = "Donaudampfschifffahrtsgesellschaftskapitänswitwenversorgungskassenvorstandssitzung";
const items = [
  { term: "Placed", value: "24 December 2026" },
  { term: "Address", value: word },
];
const spans: DescriptionListProps["items"] = [
  { term: "a", value: 1 },
  { term: "b", value: 2, span: 3 },
  { term: "c", value: 3 },
  { term: "d", value: 4, span: "full" },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <div id="narrow" style={{ width: 320 }}>
      <DescriptionList layout="side" items={items} />
    </div>
    <div id="wide" style={{ width: 640 }}>
      <DescriptionList layout="side" items={items} />
    </div>
    <div id="between" style={{ width: 200 }}>
      <DescriptionList layout="between" items={[{ term: word, value: "£1,200.00" }]} />
    </div>
    <div id="columns" style={{ width: 1000 }}>
      <DescriptionList columns={3} items={spans} />
    </div>
    {(["side", "between", "table"] as const).map((layout) => (
      <div key={layout} id={`two-${layout}`} style={{ width: 640 }}>
        <DescriptionList layout={layout}>
          <DescriptionItem>
            <DescriptionTerm>Phone numbers</DescriptionTerm>
            <DescriptionValue>+44 20 7946 0182</DescriptionValue>
            <DescriptionValue>+44 20 7946 0417</DescriptionValue>
          </DescriptionItem>
        </DescriptionList>
      </div>
    ))}
    <div id="beside" style={{ display: "flex", gap: 16 }}>
      <DescriptionList items={items.slice(0, 1).concat({ term: "Paid", value: "Yes" })} />
      <div style={{ width: 20, height: 600 }} />
    </div>
  </>,
);
