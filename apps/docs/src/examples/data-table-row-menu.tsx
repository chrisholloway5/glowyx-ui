"use client";

import {
  type DataColumn,
  DataTable,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  useDataTable,
} from "glowyx-ui";
import { CopyIcon, EllipsisIcon, EyeIcon, TrashIcon } from "lucide-react";
import { useState } from "react";

interface Recipe {
  id: string;
  name: string;
  minutes: number;
  serves: number;
}

const recipes: Recipe[] = [
  { id: "1", name: "Leek and potato soup", minutes: 40, serves: 4 },
  { id: "2", name: "Lentils with lemon", minutes: 35, serves: 2 },
  { id: "3", name: "Plum cake", minutes: 75, serves: 8 },
  { id: "4", name: "Flat bread", minutes: 25, serves: 4 },
];

const columns: DataColumn<Recipe>[] = [
  { id: "name", header: "Recipe", rowHeader: true, sortable: true },
  { id: "minutes", header: "Time", align: "end", cell: ({ minutes }) => `${minutes} min` },
  { id: "serves", header: "Serves", align: "end" },
];

export default function DataTableRowMenu() {
  const [rows, setRows] = useState(recipes);
  const [open, setOpen] = useState<string>();
  const table = useDataTable({ rows, columns, getRowId: (recipe) => recipe.id });
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <DataTable
        table={table}
        label="Recipes"
        onRowAction={(recipe) => setOpen(recipe.name)}
        empty={
          <EmptyState>
            <EmptyStateTitle>No recipes left</EmptyStateTitle>
            <EmptyStateDescription>The next one you write down stands here.</EmptyStateDescription>
          </EmptyState>
        }
        rowActions={(recipe) => (
          <Menu>
            <MenuTrigger
              render={
                <IconButton variant="ghost" size="sm" label={`Actions for ${recipe.name}`}>
                  <EllipsisIcon />
                </IconButton>
              }
            />
            <MenuContent align="end">
              <MenuItem onClick={() => setOpen(recipe.name)}>
                <EyeIcon aria-hidden="true" />
                Open
              </MenuItem>
              <MenuItem
                onClick={() =>
                  setRows([
                    ...rows,
                    { ...recipe, id: String(Date.now()), name: `${recipe.name}, copy` },
                  ])
                }
              >
                <CopyIcon aria-hidden="true" />
                Duplicate
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                variant="destructive"
                onClick={() => setRows(rows.filter(({ id }) => id !== recipe.id))}
              >
                <TrashIcon aria-hidden="true" />
                Delete
              </MenuItem>
            </MenuContent>
          </Menu>
        )}
      />
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {open ? `You have opened “${open}”.` : "Press a recipe to open it."}
      </p>
    </div>
  );
}
