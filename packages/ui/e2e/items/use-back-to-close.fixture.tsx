// The browser's own history: a page that scrolls, with a panel, a dialog in it and a link to a place; a
// drawer of filters that keeps the address in step; two pages of an app with a router; and records that
// have an address of their own.
import {
  addressField,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  useAddressState,
  useBackToClose,
  useDataTable,
  useRecordPanel,
} from "glowyx-ui";
import { type MouseEvent, useEffect, useRef, useState } from "react";

export function Layers() {
  const [panel, setPanel] = useState(false);
  const [dialog, setDialog] = useState(false);
  useBackToClose(panel, () => setPanel(false));
  useBackToClose(dialog, () => setDialog(false));
  return (
    <main style={{ height: 4000 }}>
      <div style={{ position: "fixed", top: 0, insetInlineStart: 0, padding: 16 }}>
        <button type="button" onClick={() => setPanel(!panel)}>
          Panel
        </button>
        {panel && (
          <section aria-label="Filters">
            <Dialog open={dialog} onOpenChange={setDialog}>
              <DialogTrigger>Colours</DialogTrigger>
              <DialogContent>
                <DialogTitle>Colours</DialogTitle>
                <DialogDescription>Moss, clay and slate.</DialogDescription>
              </DialogContent>
            </Dialog>
            <a href="#end">To the end</a>
          </section>
        )}
      </div>
      <p id="end" style={{ position: "absolute", top: 3000 }}>
        The end
      </p>
    </main>
  );
}

export function Filters() {
  // As an app does that keeps the drawer open over a reload.
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(sessionStorage.open === "yes"), []);
  const turn = (next: boolean) => {
    sessionStorage.open = next ? "yes" : "no";
    setOpen(next);
  };
  useBackToClose(open, () => turn(false));
  const [{ colour }, setFilters] = useAddressState({ colour: addressField.text() });
  return (
    <main>
      <button type="button" onClick={() => turn(!open)}>
        Filters
      </button>
      {open && (
        <section aria-label="Filters">
          <button type="button" onClick={() => setFilters({ colour: "moss" })}>
            Moss
          </button>
        </section>
      )}
      <output>{colour || "all"}</output>
    </main>
  );
}

/** A router as small as can be: it fetches a page before it leads there, and any Back calls it off. */
export function Pages() {
  const [path, setPath] = useState("shop");
  const [menu, setMenu] = useState(false);
  const fetching = useRef<ReturnType<typeof setTimeout>>(undefined);
  useBackToClose(menu, () => setMenu(false));
  useEffect(() => {
    const read = () => {
      clearTimeout(fetching.current);
      setPath(new URLSearchParams(location.search).get("page") ?? "shop");
    };
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const follow = (event: MouseEvent<HTMLAnchorElement>, after: number) => {
    event.preventDefault();
    const { href } = event.currentTarget;
    fetching.current = setTimeout(() => {
      history.pushState(null, "", href);
      setPath("basket");
    }, after);
    setMenu(false);
  };
  return (
    <main>
      <h1>{path}</h1>
      <button type="button" onClick={() => setMenu(!menu)}>
        Menu
      </button>
      {menu && (
        <nav aria-label="Shop">
          <a href="?page=basket" onClick={(event) => follow(event, 0)}>
            Basket
          </a>
          <a href="?page=basket" onClick={(event) => follow(event, 300)}>
            Slow basket
          </a>
        </nav>
      )}
    </main>
  );
}

const guests = ["1", "2", "3"].map((id) => ({ id, name: `Guest ${id}` }));

/** Not on the server, which isn't told the address here. */
export function Records() {
  const [isHere, setIsHere] = useState(false);
  useEffect(() => setIsHere(true), []);
  return isHere && <Guests />;
}

/** A record is opened from a list that closes, and closed with the question that is in it. */
function Guests() {
  const table = useDataTable({
    rows: guests,
    columns: [{ id: "name", header: "Name" }],
    getRowId: ({ id }) => id,
  });
  const panel = useRecordPanel({
    table,
    defaultValue: new URLSearchParams(location.search).get("guest"),
    href: (id) => (id === null ? "?" : `?guest=${id}`),
  });
  const [list, setList] = useState(false);
  const [asking, setAsking] = useState(false);
  useBackToClose(list, () => setList(false));
  useBackToClose(asking, () => setAsking(false));
  return (
    <main style={{ height: 4000 }}>
      <button type="button" onClick={() => setList(!list)}>
        Go to
      </button>
      {list && (
        <button
          type="button"
          onClick={() => {
            setList(false);
            panel.open("2");
          }}
        >
          Guest 2
        </button>
      )}
      {panel.record && (
        <section aria-label={panel.record.name}>
          <button type="button" onClick={() => setAsking(true)}>
            Delete
          </button>
          {asking && (
            <button
              type="button"
              onClick={() => {
                setAsking(false);
                panel.close();
              }}
            >
              Yes
            </button>
          )}
        </section>
      )}
    </main>
  );
}
