"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav } from "../content/nav";

export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Docs" className="flex flex-col gap-6 text-sm">
      {nav.map((group) => (
        <div key={group.title} className="flex flex-col gap-1">
          <h2 className="px-3 pb-1 font-semibold text-foreground">{group.title}</h2>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const current = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    className="block rounded-md px-3 py-1.5 text-muted-foreground outline-hidden hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                  >
                    {item.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
