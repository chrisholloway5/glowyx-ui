"use client";

import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import type { NavGroup } from "../content/nav";

/**
 * The docs sidebar. The groups come from the server layout, so the page list stays out of the
 * client bundle. On small screens the list folds away behind a "Browse docs" button.
 */
export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const listId = useId();
  const [open, setOpen] = useState(false);

  return (
    <nav aria-label="Docs" className="text-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 w-full items-center justify-between rounded-md px-3 font-medium outline-hidden hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 md:hidden"
      >
        Browse docs
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 transition-transform motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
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
                    className="block rounded-md px-3 py-1.5 text-muted-foreground outline-hidden hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground"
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
