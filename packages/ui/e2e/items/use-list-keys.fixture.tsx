import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTitle,
  Button,
  Checkbox,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  useListKeys,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [ids, setIds] = useState(["a", "b", "c"]);
  const [selected, setSelected] = useState<string[]>([]);
  const [opened, setOpened] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useListKeys({
    ids,
    columns: ["pick", "subject"],
    label: "Inbox",
    selected,
    onSelectedChange: setSelected,
    onOpen: setOpened,
    actions: [
      {
        key: "e",
        label: "Archive",
        run: (gone) => setIds((before) => before.filter((id) => !gone.includes(id))),
      },
    ],
    emptyFocus: heading,
  });
  return (
    <>
      <h2 ref={heading}>Inbox</h2>
      <button type="button">Before</button>
      <table {...list.listProps}>
        <tbody>
          {ids.map((id) => (
            <tr key={id} {...list.rowProps(id)}>
              <td {...list.cellProps(id, "pick")}>
                <Checkbox
                  aria-label={`Choose ${id}`}
                  checked={selected.includes(id)}
                  onCheckedChange={(on) =>
                    setSelected((before) =>
                      on ? [...before, id] : before.filter((each) => each !== id),
                    )
                  }
                />
              </td>
              <td {...list.cellProps(id, "subject")}>Mail {id}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button">After</button>
      <output data-testid="chosen">{list.selected.join("")}</output>
      <output data-testid="opened">{opened}</output>
    </>
  );
}

/** Rows that are taken away from a field, a menu and a dialog. */
function Trips() {
  const [ids, setIds] = useState(["1", "2", "3", "4"]);
  const [asked, setAsked] = useState<string>();
  const remove = (gone: readonly (string | undefined)[]) =>
    setIds((before) => before.filter((id) => !gone.includes(id)));
  const list = useListKeys({
    ids,
    columns: ["note", "menu"],
    label: "Trips",
    actions: [{ key: "e", label: "Archive", run: remove }],
  });
  return (
    <>
      <table {...list.listProps}>
        <tbody>
          {ids.map((id) => (
            <tr key={id} {...list.rowProps(id)}>
              <td {...list.cellProps(id, "note")}>
                <input aria-label={`Note ${id}`} />
              </td>
              <td {...list.cellProps(id, "menu")}>
                <Menu>
                  <MenuTrigger render={<Button aria-label={`More ${id}`}>…</Button>} />
                  <MenuContent>
                    <MenuItem onClick={() => remove([id])}>Remove</MenuItem>
                    <MenuItem onClick={() => setAsked(id)}>Remove…</MenuItem>
                  </MenuContent>
                </Menu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <AlertDialog
        open={asked !== undefined}
        onOpenChange={(open) => {
          if (!open) setAsked(undefined);
        }}
      >
        <AlertDialogContent
          finalFocus={() => {
            list.focus();
            return false;
          }}
        >
          <AlertDialogTitle>Remove this trip?</AlertDialogTitle>
          <AlertDialogClose onClick={() => remove([asked])}>Yes, remove it</AlertDialogClose>
        </AlertDialogContent>
      </AlertDialog>
      <button type="button" onClick={() => remove(["1"])}>
        Somebody else removes trip 1
      </button>
    </>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <>
      <Page />
      <Trips />
    </>,
  );
