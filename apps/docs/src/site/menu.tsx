"use client";

import { Button } from "glowyx-ui";
import { Menu as MenuIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ComponentType, useState } from "react";
import { withBasePath } from "./base-path";
import { wear } from "./looks";
import type { MenuDrawerProps } from "./menu-drawer";

/** The button for all pages of the docs, below 1024 px. What it opens is fetched with the first press. */
export function Menu() {
  const pathname = usePathname();
  const [Drawer, setDrawer] = useState<ComponentType<MenuDrawerProps>>();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function show() {
    if (Drawer) return setOpen(true);
    setLoading(true);
    try {
      const { MenuDrawer } = await import("./menu-drawer");
      setDrawer(() => MenuDrawer);
      setOpen(true);
    } catch {
      // After a deploy, or without a connection. That page leads to the same places.
      location.assign(withBasePath("/docs/components/"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div data-needs-script="" className="lg:hidden">
      <Button
        {...wear("look-icon")}
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        loading={loading}
        onClick={show}
      >
        <MenuIcon aria-hidden="true" className="size-5" />
      </Button>
      {Drawer ? <Drawer open={open} onOpenChange={setOpen} pathname={pathname} /> : null}
    </div>
  );
}
