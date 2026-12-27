import { Checkbox, useListKeys } from "glowyx-ui";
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

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
