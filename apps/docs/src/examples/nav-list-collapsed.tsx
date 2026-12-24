"use client";

import {
  Button,
  NavList,
  NavListBadge,
  NavListGroup,
  NavListIcon,
  NavListItem,
  NavListLink,
  NavListSub,
  NavListSubTrigger,
} from "glowyx-ui";
import { ChartNoAxesColumn, House, Inbox, Package, PanelLeft } from "lucide-react";
import { useState } from "react";

export default function NavListCollapsed() {
  const [collapsed, setCollapsed] = useState(true);
  return (
    <div className={`flex flex-col items-start gap-3 ${collapsed ? "" : "w-56"}`}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Collapse the navigation"
        aria-pressed={collapsed}
        onClick={() => setCollapsed(!collapsed)}
      >
        <PanelLeft className="rtl:-scale-x-100" />
      </Button>
      <NavList label="Shop" collapsed={collapsed}>
        <NavListItem>
          <NavListLink href="#" current>
            <NavListIcon>
              <House />
            </NavListIcon>
            Home
          </NavListLink>
        </NavListItem>
        <NavListItem>
          <NavListLink href="#">
            <NavListIcon>
              <Inbox />
            </NavListIcon>
            Messages
            <NavListBadge value={3} label="3 unread" />
          </NavListLink>
        </NavListItem>
        <NavListItem value="products">
          <NavListLink href="#">
            <NavListIcon>
              <Package />
            </NavListIcon>
            Products
          </NavListLink>
          <NavListSubTrigger />
          <NavListSub>
            <NavListItem>
              <NavListLink href="#">Stock</NavListLink>
            </NavListItem>
            <NavListItem>
              <NavListLink href="#">Collections</NavListLink>
            </NavListItem>
          </NavListSub>
        </NavListItem>
        <NavListGroup label="Reports">
          <NavListItem>
            <NavListLink href="#">
              <NavListIcon>
                <ChartNoAxesColumn />
              </NavListIcon>
              Sales
            </NavListLink>
          </NavListItem>
          <NavListItem>
            <NavListLink href="#">Returns</NavListLink>
          </NavListItem>
        </NavListGroup>
      </NavList>
    </div>
  );
}
