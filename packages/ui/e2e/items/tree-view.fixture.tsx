import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  MenuItem,
  type TreeNode,
  TreeView,
  type TreeViewActions,
  type TreeViewProps,
} from "glowyx-ui";
import { useRef, useState } from "react";

const shop: TreeNode[] = [
  {
    id: "kitchen",
    label: "Kitchen",
    children: [
      {
        id: "pans",
        label: "Pans",
        children: [
          { id: "crepe", label: "Crêpe pans" },
          { id: "wok", label: "Woks" },
        ],
      },
      { id: "knives", label: "Knives" },
    ],
  },
  { id: "garden", label: "Garden", children: [{ id: "hose", label: "Hoses" }] },
  { id: "gifts", label: "Gifts", disabled: true },
];

const Shop = (props: Partial<TreeViewProps>) => (
  <TreeView label="Shop" nodes={shop} style={{ width: 300 }} {...props} />
);

export const Basic = () => <Shop defaultExpanded={["kitchen"]} selectionMode="single" guides />;
export const Sizes = () => (
  <>
    <Shop size="sm" />
    <Shop size="md" />
    <Shop size="lg" />
  </>
);
export const Ticks = () => <Shop defaultExpanded selectionMode="checkbox" />;

function Menus({ nodes: start = shop, ...props }: Partial<TreeViewProps>) {
  const [nodes, setNodes] = useState(start);
  return (
    <Shop
      defaultExpanded={["kitchen"]}
      selectionMode="single"
      {...props}
      nodes={nodes}
      itemMenu={(node) =>
        node.id !== "garden" && (
          <>
            <MenuItem>About {node.label}</MenuItem>
            <MenuItem onClick={() => setNodes((now) => now.filter((one) => one !== node))}>
              Delete
            </MenuItem>
          </>
        )
      }
    />
  );
}
export const Menu = () => <Menus />;

/** Twelve levels, with long names in two scripts. */
const deep = Array.from({ length: 12 }, (_, at) => 12 - at).reduce<TreeNode[]>(
  (children, level) => [
    { id: `level-${level}`, label: `Level ${level} of the archive`, children },
    {
      id: `arabic-${level}`,
      label: "ثلاثة كتب عن البحر والسفن القديمة (المجلد الثاني)",
    },
    { id: `word-${level}`, label: "Donaudampfschifffahrtsgesellschaftskapitänsmütze" },
  ],
  [],
);
export const Deep = () => (
  <Shop nodes={deep} defaultExpanded guides style={{ width: 220 }} selectionMode="checkbox" />
);

const many: TreeNode[] = Array.from({ length: 100 }, (_, shelf) => ({
  id: `shelf-${shelf}`,
  label: `Shelf ${shelf}`,
  children: Array.from({ length: 99 }, (_, box) => ({
    id: `box-${shelf}-${box}`,
    label: `Box ${shelf}.${box}`,
  })),
}));
export const Many = () => {
  const actions = useRef<TreeViewActions>(null);
  const [search, setSearch] = useState("");
  return (
    <>
      <button type="button" onClick={() => actions.current?.reveal("box-70-50")}>
        Show box 70.50
      </button>
      <input
        aria-label="Search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <Shop
        nodes={many}
        defaultExpanded
        search={search}
        actionsRef={actions}
        style={{ width: 300, height: 400 }}
      />
    </>
  );
};
/** Without a height, so it scrolls with the page. */
export const Page = () => <Shop nodes={many} defaultExpanded />;

export const InDialog = () => (
  <Dialog>
    <DialogTrigger>Choose a box</DialogTrigger>
    <DialogContent>
      <DialogTitle>Boxes</DialogTitle>
      <Shop nodes={many} defaultExpanded style={{ height: 300 }} />
    </DialogContent>
  </Dialog>
);

const coast: TreeNode[] = [
  { id: "coast", label: "Coast", hasChildren: true },
  { id: "hills", label: "Hills" },
];
export const Loading = () => <Shop nodes={coast} loadChildren={() => new Promise(() => {})} />;
export const Failing = () => (
  <Shop nodes={coast} loadChildren={() => Promise.reject(new Error("offline"))} />
);
