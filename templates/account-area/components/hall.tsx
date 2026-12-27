"use client";

import {
  MenuLinkItem,
  MenuSeparator,
  SkipLink,
  toast,
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  UserMenuSignOut,
  UserMenuTheme,
  UserMenuTrigger,
  useTheme,
} from "glowyx-ui";
import { KeySquareIcon, Settings2Icon, ShieldCheckIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { addressOf, inside } from "@/content/site";
import { SampleStrip } from "@/stand-in/strip";
import { Brand } from "./brand";
import { Bricks } from "./house";
import { useSession } from "./session";

const rooms = [
  { ...inside.keys, icon: <KeySquareIcon /> },
  { ...inside.settings, icon: <Settings2Icon /> },
];

/** What stands round every page behind the door: the lintel, the two rooms, and the plate of who is in. */
export function Hall({ children }: { children: ReactNode }) {
  const path = addressOf(usePathname());
  return (
    <>
      <SkipLink />
      {/* It says that nothing here is real, and goes with the folder stand-in. */}
      <SampleStrip />
      <header className="border-stone-edge border-b bg-stone print:hidden">
        <div className="relative isolate h-2.5 overflow-hidden">
          <Bricks />
        </div>
        <div className="mx-auto flex min-h-14 w-full max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-1.5 sm:gap-x-6">
          <a
            href={inside.keys.href}
            className="me-auto min-w-0 rounded-xs focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
          >
            <Brand />
          </a>
          <nav aria-label="Rooms">
            <ul className="flex gap-1">
              {rooms.map(({ href, title, icon }) => (
                <li key={href}>
                  <a
                    href={href}
                    aria-current={path === href || path.startsWith(`${href}/`) ? "page" : undefined}
                    className="flex min-h-10 items-center gap-2 border-transparent border-b-3 px-2.5 font-medium text-sm hover:border-stone-edge focus-visible:outline-2 focus-visible:outline-ring aria-[current]:border-primary [&>svg]:size-4 max-sm:[&>svg]:hidden"
                  >
                    {icon}
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <Plate />
        </div>
      </header>
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
    </>
  );
}

function Plate() {
  const { me, signOut, isClosed } = useSession();
  const { mode, setMode } = useTheme();
  if (isClosed) return null;
  return (
    <UserMenu name={me?.name} email={me?.email} image={me?.picture} loading={!me}>
      <UserMenuTrigger size="sm" />
      <UserMenuContent className="min-w-64">
        <UserMenuHeader />
        <MenuSeparator />
        <MenuLinkItem href={inside.profile.href}>
          <Settings2Icon /> {inside.profile.title}
        </MenuLinkItem>
        <MenuLinkItem href={inside.security.href}>
          <ShieldCheckIcon /> {inside.security.title}
        </MenuLinkItem>
        <UserMenuTheme value={mode} onValueChange={setMode} />
        <MenuSeparator />
        <UserMenuSignOut
          onSignOut={signOut}
          onError={() =>
            toast.error("You are still signed in", {
              description: "No answer came. Check your connection and try again.",
            })
          }
        />
      </UserMenuContent>
    </UserMenu>
  );
}
