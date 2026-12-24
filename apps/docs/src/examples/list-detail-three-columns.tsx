"use client";

import {
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailList,
} from "glowyx-ui";
import { useState } from "react";

const folders = [
  {
    name: "Recipes",
    notes: [
      { title: "Flat bread", text: "Flour, water, salt and a very hot pan. Two minutes a side." },
      { title: "Plum jam", text: "Two parts plums, one part sugar. Stir until it falls in drops." },
    ],
  },
  {
    name: "Garden",
    notes: [
      { title: "What to sow in March", text: "Peas outside. Tomatoes on the window sill." },
      { title: "Pruning the pear", text: "On a dry day in February, down to three buds." },
    ],
  },
];

const row =
  "flex min-h-9 w-full items-center rounded-md px-3 text-start font-medium hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset aria-current:bg-muted forced-colors:aria-current:underline";

export default function ListDetailThreeColumns() {
  const [folder, setFolder] = useState(folders[0]);
  const [folderOpen, setFolderOpen] = useState(false);
  const [title, setTitle] = useState<string | null>(null);
  const note = folder?.notes.find((each) => each.title === title);
  return (
    <div className="h-72 w-full max-w-4xl overflow-hidden rounded-lg border border-border text-sm">
      <ListDetail open={folderOpen} onOpenChange={setFolderOpen} listWidth="10rem" narrowBelow="sm">
        <ListDetailList label="Folders">
          <ul className="p-1.5">
            {folders.map((each) => (
              <li key={each.name}>
                <button
                  type="button"
                  aria-current={each === folder}
                  className={row}
                  onClick={() => {
                    setFolder(each);
                    setFolderOpen(true);
                    setTitle(null);
                  }}
                >
                  {each.name}
                </button>
              </li>
            ))}
          </ul>
        </ListDetailList>
        <ListDetailContent label="Folder" restoreKey={folder?.name}>
          <ListDetail
            open={note !== undefined}
            onOpenChange={(open) => {
              if (!open) setTitle(null);
            }}
            listWidth="13rem"
            narrowBelow="sm"
          >
            <ListDetailList label="Notes">
              <div className="p-1.5">
                <ListDetailBack label="Folders" />
                <h3 className="px-3 py-1.5 text-muted-foreground">{folder?.name}</h3>
                <ul>
                  {folder?.notes.map((each) => (
                    <li key={each.title}>
                      <button
                        type="button"
                        aria-current={each === note}
                        className={row}
                        onClick={() => setTitle(each.title)}
                      >
                        {each.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </ListDetailList>
            <ListDetailContent label="Note" restoreKey={title ?? undefined}>
              {note ? (
                <article className="p-4">
                  <ListDetailBack label={folder?.name} className="-ms-2 mb-2" />
                  <h4 className="font-semibold text-base">{note.title}</h4>
                  <p className="mt-2 leading-6">{note.text}</p>
                </article>
              ) : (
                <ListDetailEmpty>Choose a note.</ListDetailEmpty>
              )}
            </ListDetailContent>
          </ListDetail>
        </ListDetailContent>
      </ListDetail>
    </div>
  );
}
