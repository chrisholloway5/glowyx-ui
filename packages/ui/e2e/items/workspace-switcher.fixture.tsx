import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  WorkspaceSwitcher,
  WorkspaceSwitcherAction,
  WorkspaceSwitcherContent,
  type WorkspaceSwitcherEntry,
  type WorkspaceSwitcherProps,
  WorkspaceSwitcherTrigger,
  type WorkspaceSwitcherTriggerProps,
} from "glowyx-ui";
import { type ReactNode, useEffect, useState } from "react";

const teams: WorkspaceSwitcherEntry[] = [
  { id: "harbour", name: "Harbour Team", detail: "12 people" },
  { id: "lakeside", name: "Lakeside Clinic", detail: "38 people" },
  { id: "night", name: "Night Shift", detail: "5 people" },
];

const Page = ({ children }: { children?: ReactNode }) => (
  <main style={{ padding: 16 }}>{children}</main>
);

function Switcher({
  trigger,
  children,
  ...props
}: Partial<WorkspaceSwitcherProps> & {
  trigger?: WorkspaceSwitcherTriggerProps & { [data: `data-${string}`]: string };
}) {
  return (
    <WorkspaceSwitcher items={teams} defaultValue="harbour" {...props}>
      <WorkspaceSwitcherTrigger {...trigger} />
      <WorkspaceSwitcherContent>{children}</WorkspaceSwitcherContent>
    </WorkspaceSwitcher>
  );
}

const root = { "data-glowyx-workspace-switcher": "" };

/** Three teams, an action that opens a dialog, and a control before and after. */
export const Plain = () => {
  const [making, setMaking] = useState(false);
  return (
    <Page>
      <button type="button">Before</button>
      <div style={{ width: 240, margin: "16px 0" }}>
        <Switcher trigger={root}>
          <WorkspaceSwitcherAction onClick={() => setMaking(true)}>
            New team
          </WorkspaceSwitcherAction>
        </Switcher>
      </div>
      <button type="button">After</button>
      <Dialog open={making} onOpenChange={setMaking}>
        <DialogContent>
          <DialogTitle>New team</DialogTitle>
          <DialogClose>Never mind</DialogClose>
        </DialogContent>
      </Dialog>
    </Page>
  );
};

const wide = "W".repeat(40);

/** A long list with names that are hard to place, in a row beside something else. */
export const Many = () => (
  <Page>
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <Switcher
        items={[
          { id: "wide", name: wide, detail: "The longest name of them all, and it goes on" },
          { id: "arabic", name: "فريق الميناء", detail: "٣ أشخاص" },
          ...Array.from({ length: 38 }, (_, at) => ({ id: `t${at}`, name: `Team ${at + 1}` })),
        ]}
        defaultValue="wide"
        trigger={{ variant: "outline", ...root }}
      />
      <button type="button" style={{ flexShrink: 0 }}>
        Help
      </button>
    </div>
  </Page>
);

/** Folds and unfolds as a sidebar does. */
export const Folding = () => {
  const [collapsed, setCollapsed] = useState(true);
  return (
    <Page>
      <button type="button" onClick={() => setCollapsed(!collapsed)}>
        Fold
      </button>
      <div style={{ width: collapsed ? 36 : 240, marginTop: 16 }}>
        <Switcher collapsed={collapsed} trigger={root}>
          <WorkspaceSwitcherAction>New team</WorkspaceSwitcherAction>
        </Switcher>
      </div>
    </Page>
  );
};

/** Each team is a page. */
export const Links = () => {
  const [chosen, setChosen] = useState("");
  return (
    <Page>
      <Switcher
        items={teams.map((team) => ({ ...team, href: `#${team.id}` }))}
        onValueChange={setChosen}
        trigger={root}
      />
      <p>Chosen: {chosen}</p>
    </Page>
  );
};

/** What stands in for the button is as high as the button. */
export const Sizes = () => (
  <Page>
    {(["sm", "md", "lg"] as const).map((size) => (
      <div key={size} style={{ width: 240 }}>
        <Switcher trigger={{ size, ...root }} />
        <Switcher trigger={{ size, ...root }} items={[]} loading />
        <Switcher trigger={{ size, ...root }} items={teams.slice(0, 1)} />
        <Switcher trigger={{ size, ...root }} value={null} />
      </div>
    ))}
  </Page>
);

/** The teams come after a moment. */
export const Loading = () => {
  const [items, setItems] = useState<WorkspaceSwitcherEntry[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => setItems(teams), 300);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Page>
      <div style={{ width: 240 }}>
        <Switcher items={items} loading={items.length === 0} trigger={root} />
      </div>
      <p>Below it</p>
    </Page>
  );
};
