"use client";

import { cn } from "cn";
import { Button } from "glowyx-ui";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { NavGroup } from "../content/nav";

/**
 * The docs sidebar. The groups come from the server layout, so the page list stays out of the
 * client bundle. On small screens the list folds away behind a "Browse docs" button. On wider ones
 * it stays beside the page and scrolls on its own: it is taller than most windows.
 */
export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // Brings the current page's link into view. scrollIntoView could move the page as well.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the current link changes with the path
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector("[aria-current=page]");
    if (!nav || !link) return;
    const box = nav.getBoundingClientRect();
    const { top, bottom } = link.getBoundingClientRect();
    if (top < box.top || bottom > box.bottom)
      nav.scrollTop += (top + bottom) / 2 - (box.top + box.bottom) / 2;
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label="Docs"
      // The padding, and the margin that makes up for it, keep the focus rings whole.
      className="text-sm md:sticky md:top-25 md:-m-1 md:max-h-[calc(100dvh-6.5rem)] md:scroll-py-1 md:overflow-y-auto md:overscroll-contain md:p-1"
    >
      <Button
        variant="ghost"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className="w-full justify-between px-3 md:hidden"
      >
        Browse docs
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 transition-transform motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </Button>
      <div
        id={listId}
        className={cn("flex-col gap-6 pt-4 md:flex md:pt-0", open ? "flex" : "hidden")}
      >
        {groups.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            <h2 className="px-3 pb-1 font-semibold text-foreground">{group.title}</h2>
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={pathname === item.href ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className="block rounded-md px-3 py-1.5 text-muted-foreground focus-visible:outline-hidden hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
