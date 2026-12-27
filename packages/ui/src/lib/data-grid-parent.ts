import { createContext } from "react";
import type { DataGridHandle } from "./data-grid-store.js";

/** The Data Grid around a part. Parts read it with `useDataGrid`. */
export const DataGridContext = createContext<DataGridHandle<unknown> | null>(null);
