import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  OrgChart,
  OrgChartNode,
  type OrgChartProps,
  PanZoom,
  PanZoomContent,
  type TreeNode,
} from "glowyx-ui";
import { useState } from "react";

const company: TreeNode[] = [
  {
    id: "ana",
    label: "Ana Silva",
    children: [
      {
        id: "tom",
        label: "Tom Baker",
        children: [
          { id: "lea", label: "Lea Fischer" },
          { id: "noah", label: "Noah Clarke" },
        ],
      },
      { id: "mei", label: "Mei Tanaka", children: [{ id: "ivy", label: "Ivy Chen" }] },
      { id: "omar", label: "Omar Haddad", children: [{ id: "ben", label: "Ben Ito" }] },
    ],
  },
];
/** Some with a team and some without, side by side. */
const mixed: TreeNode[] = [
  {
    id: "ana",
    label: "Ana Silva",
    children: [
      { id: "tom", label: "Tom Baker", children: [{ id: "lea", label: "Lea Fischer" }] },
      { id: "mei", label: "Mei Tanaka" },
      { id: "omar", label: "Omar Haddad" },
      { id: "ivy", label: "Ivy Chen" },
    ],
  },
];
const many: TreeNode[] = [
  {
    id: "top",
    label: "The one at the top",
    children: Array.from({ length: 14 }, (_, at) => ({
      id: `lead ${at}`,
      label: `Lead ${at}`,
      children: [
        {
          id: `${at} a`,
          label: `Second ${at}`,
          children: [{ id: `${at} c`, label: `Third ${at}` }],
        },
        {
          id: `${at} b`,
          label: `Other ${at}`,
          children: [{ id: `${at} d`, label: `Fourth ${at}` }],
        },
      ],
    })),
  },
];
const wideNames: TreeNode[] = [
  {
    id: "w",
    label: "W".repeat(40),
    children: [
      { id: "a", label: "عبد الرحمن بن محمد الأنصاري" },
      { id: "m", label: "M".repeat(40), children: [{ id: "n", label: "N".repeat(40) }] },
    ],
  },
];

const Chart = ({ children, ...props }: Partial<OrgChartProps>) => (
  <OrgChart label="Company" nodes={company} {...props}>
    {children ?? (() => <OrgChartNode description="What they do" />)}
  </OrgChart>
);

export const Auto = () => <Chart defaultExpanded />;
export const Always = () => <Chart defaultExpanded layout="chart" />;
export const Mixed = () => <Chart nodes={mixed} defaultExpanded />;
export const Names = () => <Chart nodes={wideNames} defaultExpanded />;
export const Many = () => <Chart nodes={many} />;
export const ManyFocused = () => <Chart nodes={many} focusId="12 c" />;
export const InARow = () => (
  <div style={{ display: "flex", gap: 16 }}>
    <p style={{ width: 100, flexShrink: 0 }}>Beside it</p>
    <Chart defaultExpanded />
  </div>
);

export function Find({ nodes = company }: { nodes?: TreeNode[] }) {
  const [id, setId] = useState<string | null>(null);
  return (
    <>
      {["noah", "ivy", "ben", "7 d", "mei"].map((each) => (
        <button key={each} type="button" onClick={() => setId(each)}>
          Find {each}
        </button>
      ))}
      <Chart nodes={nodes} focusId={id} defaultOpenDepth={2} />
    </>
  );
}
export const FindMany = () => <Find nodes={many} />;
export const FindMixed = () => <Find nodes={mixed} />;

export function Pressed() {
  const [last, setLast] = useState("nobody");
  return (
    <>
      <p>Pressed: {last}</p>
      <Chart defaultExpanded>
        {(node) => <OrgChartNode description="What they do" onClick={() => setLast(node.label)} />}
      </Chart>
    </>
  );
}

export const InADialog = () => (
  <Dialog>
    <DialogTrigger>Open</DialogTrigger>
    <DialogContent>
      <DialogTitle>Who leads whom</DialogTitle>
      <Chart nodes={many} layout="chart" />
    </DialogContent>
  </Dialog>
);

export const InPanZoom = () => (
  <PanZoom label="Company" actualSize minZoom={0.4} style={{ height: 400 }}>
    <PanZoomContent width={800} height={420}>
      <Chart defaultExpanded layout="chart" />
    </PanZoomContent>
  </PanZoom>
);
