import {
  Button,
  type OptionNode,
  TreeSelect,
  TreeSelectContent,
  type TreeSelectContentProps,
  type TreeSelectProps,
  TreeSelectTrigger,
  type TreeSelectTriggerProps,
} from "glowyx-ui";
import { useState } from "react";

const branch = (label: string, children: readonly (string | OptionNode)[]): OptionNode => ({
  value: label,
  label,
  children: children.map((one) => (typeof one === "string" ? { value: one, label: one } : one)),
});

const plants: OptionNode[] = [
  branch("Trees", [branch("Needles", ["Fir", "Pine", "Yew"]), branch("Leaves", ["Ash", "Oak"])]),
  branch("Herbs", ["Mint", "Sage", "Thyme"]),
  { value: "Moss", label: "Moss" },
];
const beds = Array.from({ length: 40 }, (_, at) => ({
  value: `Bed ${at + 1}`,
  label: `Bed ${at + 1}`,
}));
/** 100 branches with 100 ends each. */
const seeds = Array.from({ length: 100 }, (_, drawer) =>
  branch(
    `Drawer ${drawer + 1}`,
    Array.from({ length: 100 }, (_, at) => `Seed ${drawer * 100 + at + 1}`),
  ),
);

type PageProps = Partial<TreeSelectProps> & {
  width?: number | string;
  /** How far down the field stands. */
  above?: number;
  trigger?: TreeSelectTriggerProps;
  content?: TreeSelectContentProps;
};

/** The field in a form, what it has told, and something below that would be pushed. */
function Page({ width, above = 0, trigger, content, ...props }: PageProps) {
  const [told, setTold] = useState<unknown>(null);
  const [sent, setSent] = useState<string[]>([]);
  const own = { options: plants, name: "plant", onValueChange: setTold, ...props };
  return (
    <form
      style={{ fontFamily: "Arial", padding: 16, width, boxSizing: "border-box" }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent([...sent, new FormData(event.currentTarget).getAll("plant").join("+")]);
      }}
    >
      <div style={{ height: above }} />
      <TreeSelect {...(own as TreeSelectProps)}>
        <TreeSelectTrigger aria-label="Plant" placeholder="Choose a plant" {...trigger} />
        <TreeSelectContent {...content} />
      </TreeSelect>
      <p data-testid="below" style={{ marginTop: 24, marginBottom: above }}>
        <output data-testid="told">{JSON.stringify(told)}</output>{" "}
        <output data-testid="sent">{JSON.stringify(sent)}</output>
      </p>
      <Button type="submit">Save</Button>
    </form>
  );
}

export function Plants() {
  return <Page width={400} />;
}

export function Several() {
  return <Page width={400} multiple defaultValue={["Fir", "Pine", "Mint"]} />;
}

export function Rows() {
  return <Page width={400} multiple defaultExpanded="all" defaultValue={["Fir"]} />;
}

export function FarDown() {
  return <Page width={400} above={900} options={beds} defaultValue="Bed 34" />;
}

export function Thousands() {
  return <Page width={400} options={seeds} defaultExpanded="all" defaultValue="Seed 7777" />;
}

export function Remote() {
  const load = ({ label }: OptionNode) =>
    new Promise<OptionNode[]>((resolve, reject) => {
      const answer = ({ detail }: CustomEvent<string[] | null>) =>
        detail ? resolve(detail.map((one) => ({ value: one, label: one }))) : reject(new Error());
      window.addEventListener(`answer-${label}`, answer as EventListener, { once: true });
    });
  const options = ["North", "South"].map((one) => ({ value: one, label: one, hasChildren: true }));
  return (
    <Page
      width={400}
      options={options}
      selectable="leaves"
      loadChildren={load}
      defaultValue="Harbour"
      knownOptions={[{ value: "Harbour", label: "Harbour" }]}
    />
  );
}

const wide = "WMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWM";
const deep = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"].reduceRight<OptionNode>(
  (below, level) => branch(`Level ${level}`, [below]),
  { value: "end", label: "The end of a long way down" },
);
const awkward = [
  branch(wide, [`${wide} ${wide}`, "constructor"]),
  branch("شركة النور", ["فرع المدينة"]),
  deep,
];

export function Awkward() {
  return (
    <div>
      <Page options={awkward} defaultExpanded="all" defaultValue={`${wide} ${wide}`} />
      <Page
        options={awkward}
        multiple
        defaultValue={[wide, "فرع المدينة", "end"]}
        trigger={{ "aria-label": "Plants" }}
      />
    </div>
  );
}

export function BesideAButton() {
  return (
    <div style={{ display: "flex", gap: 8, width: 360, padding: 16 }}>
      <TreeSelect options={awkward} defaultValue={wide}>
        <TreeSelectTrigger aria-label="Plant" />
        <TreeSelectContent />
      </TreeSelect>
      <Button style={{ flexShrink: 0 }}>Export</Button>
    </div>
  );
}
