import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  SelectionBar,
  SelectionBarAction,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
  type SelectionBarProps,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const names = ["Share", "Move", "Copy", "Tag", "Download", "Archive"];
const icon = <svg viewBox="0 0 24 24" aria-hidden="true" />;

interface ListProps extends Partial<SelectionBarProps> {
  id: string;
  rows: number;
  /** Other actions, in words alone. */
  actions?: string[] | undefined;
}

function List({ id, rows, actions, ...props }: ListProps) {
  const [ids, setIds] = useState(() => Array.from({ length: rows }, (_, at) => at));
  const [selected, setSelected] = useState<number[]>([]);
  const [asks, setAsks] = useState(false);
  return (
    <section data-testid={id}>
      {ids.map((at) => (
        <label key={at} style={{ display: "block", height: 40 }}>
          <input
            type="checkbox"
            checked={selected.includes(at)}
            onChange={({ target }) =>
              setSelected((now) =>
                target.checked ? [...now, at] : now.filter((other) => other !== at),
              )
            }
          />
          {id} {at}
        </label>
      ))}
      <SelectionBar
        locale="en"
        count={selected.length}
        total={1240}
        onSelectAll={() => setSelected(ids)}
        onClear={() => setSelected([])}
        {...props}
      >
        <SelectionBarCount />
        <SelectionBarActions>
          {(actions ?? names).map((name) => (
            <SelectionBarAction key={name} icon={actions ? undefined : icon}>
              {name}
            </SelectionBarAction>
          ))}
          <SelectionBarAction variant="destructive" onClick={() => setAsks(true)}>
            Delete
          </SelectionBarAction>
        </SelectionBarActions>
        <SelectionBarClear />
      </SelectionBar>
      <Dialog open={asks} onOpenChange={setAsks}>
        <DialogContent>
          <DialogTitle>Delete them?</DialogTitle>
          <Button
            onClick={() => {
              setIds(ids.filter((at) => !selected.includes(at)));
              setSelected([]);
              setAsks(false);
            }}
          >
            Yes
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** An action whose words get longer as it is pressed. */
function Words() {
  const [isOn, setIsOn] = useState(false);
  return (
    <section data-testid="words">
      <SelectionBar locale="en" count={2} total={12}>
        <SelectionBarCount />
        <SelectionBarActions>
          <SelectionBarAction>Share</SelectionBarAction>
          <SelectionBarAction onClick={() => setIsOn(!isOn)}>
            {isOn ? "Tell nobody about these any more" : "Follow"}
          </SelectionBarAction>
        </SelectionBarActions>
      </SelectionBar>
    </section>
  );
}

function App() {
  const [width, setWidth] = useState(300);
  return (
    <main>
      <button type="button" onClick={() => setWidth(900)}>
        Wider
      </button>
      <div style={{ width, maxWidth: "100%" }}>
        <List id="panel" rows={3} />
      </div>
      <List id="top" rows={3} side="top" />
      <List
        id="head"
        rows={3}
        variant="replace"
        head={
          <div style={{ height: 40 }}>
            <button type="button">Sort by name</button>
          </div>
        }
      />
      <Words />
      <List id="few" rows={3} total={3} actions={["Approve", "Reject"]} />
      <List id="long" rows={60} />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
