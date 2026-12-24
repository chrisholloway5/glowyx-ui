"use client";

import { guides, nav, overviews } from "../generated/nav";
import { Sidebar } from "./sidebar";

const first = [...guides, ...overviews];

/**
 * The sidebar with every page in it. The list is part of the script, which a browser keeps from page
 * to page, and not of each page: with hundreds of pieces it would weigh more than most pages do.
 */
export function DocsSidebar() {
  return <Sidebar guides={first} categories={nav} />;
}
