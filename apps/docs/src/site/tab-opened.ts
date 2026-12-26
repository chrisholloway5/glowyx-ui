"use client";

import { createContext, useContext } from "react";

export const TabOpened = createContext(true);

/**
 * Whether the tab that something stands in was opened in this visit. Until then its HTML is for search
 * engines and for a page without script: what only script brings to life is left out, which was a third
 * of a piece's page. With the press that opens the tab it is there, before anything is painted.
 *
 * Apart from tabs.tsx, because a copy button asks this on pages that have no tabs: with it would come
 * the library's Tabs, 13 kB of script.
 */
export const useOpened = () => useContext(TabOpened);
