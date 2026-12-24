"use client";

import { ListDetail, ListDetailBack, ListDetailContent, ListDetailList } from "glowyx-ui";
import { useState } from "react";

const repairs = [
  { id: 218, thing: "Coffee grinder", fault: "Runs, but doesn't grind", since: "Monday" },
  { id: 217, thing: "Desk lamp", fault: "Flickers when it gets warm", since: "Friday" },
  { id: 214, thing: "Record player", fault: "Turns too fast", since: "2 December" },
];

export default function ListDetailResizable() {
  const [id, setId] = useState(218);
  const [open, setOpen] = useState(false);
  const repair = repairs.find((each) => each.id === id);
  return (
    <div className="h-72 w-full overflow-hidden rounded-lg border border-border text-sm">
      <ListDetail
        open={open}
        onOpenChange={setOpen}
        listWidth="15rem"
        narrowBelow="sm"
        resizable
        saveAs="repairs"
        labels={{ resize: "Resize the list of repairs", aside: "The repair in short" }}
        aside={
          <dl className="p-4">
            <dt className="text-muted-foreground">Number</dt>
            <dd className="mb-3">{repair?.id}</dd>
            <dt className="text-muted-foreground">Here since</dt>
            <dd>{repair?.since}</dd>
          </dl>
        }
      >
        <ListDetailList label="Repairs">
          <ul className="p-1.5">
            {repairs.map(({ id: each, thing }) => (
              <li key={each}>
                <button
                  type="button"
                  aria-current={each === id}
                  onClick={() => {
                    setId(each);
                    setOpen(true);
                  }}
                  className="wrap-anywhere min-h-9 w-full rounded-md px-3 py-1.5 text-start font-medium hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset aria-current:bg-muted forced-colors:aria-current:underline"
                >
                  {thing}
                </button>
              </li>
            ))}
          </ul>
        </ListDetailList>
        <ListDetailContent label="Repair" restoreKey={String(id)}>
          <div className="p-5">
            <ListDetailBack label="Repairs" className="-ms-2 mb-3" />
            <h3 className="font-semibold text-lg">{repair?.thing}</h3>
            <p className="mt-2">{repair?.fault}</p>
          </div>
        </ListDetailContent>
      </ListDetail>
    </div>
  );
}
