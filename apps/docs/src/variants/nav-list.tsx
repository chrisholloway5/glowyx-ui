import { NavList, NavListIcon, NavListItem, NavListLink, NavListSkeleton } from "glowyx-ui";
import { ChartNoAxesColumn, House } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type navList from "../content/items/nav-list.ts";

export default function NavListVariant({
  variant,
  size,
  collapsed,
  state,
}: CombinationOf<typeof navList>) {
  return (
    <NavList
      label="Main"
      variant={variant}
      size={size}
      collapsed={collapsed}
      className={collapsed ? undefined : "w-44 max-w-full"}
    >
      {state === "loading" ? (
        <NavListSkeleton count={2} />
      ) : (
        <>
          <NavListItem>
            <NavListLink
              href="#"
              current={state === "current"}
              pending={state === "pending"}
              disabled={state === "disabled"}
            >
              <NavListIcon>
                <ChartNoAxesColumn />
              </NavListIcon>
              Reports
            </NavListLink>
          </NavListItem>
          <NavListItem>
            <NavListLink href="#">
              <NavListIcon>
                <House />
              </NavListIcon>
              Overview
            </NavListLink>
          </NavListItem>
        </>
      )}
    </NavList>
  );
}
