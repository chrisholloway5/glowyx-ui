import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-border border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link
          href="/"
          className="whitespace-nowrap rounded-md font-extrabold font-stretch-expanded text-lg tracking-tight focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          Glowyx UI
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm">
          <Link
            href="/docs/getting-started/"
            className="rounded-md p-2 text-muted-foreground focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring sm:px-3"
          >
            Docs
          </Link>
          {/* There is no room for it beside the others on the narrowest phones. */}
          <a
            href="https://github.com/chrisholloway5/glowyx-ui/wiki"
            className="rounded-md p-2 text-muted-foreground focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring max-[22.5rem]:hidden sm:px-3"
          >
            Wiki
          </a>
          <a
            href="https://github.com/chrisholloway5/glowyx-ui"
            // The narrowest phones have no room for it beside the two switches.
            className="rounded-md p-2 text-muted-foreground focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring max-[22rem]:hidden sm:px-3"
          >
            GitHub
          </a>
        </nav>
        <div className="ms-auto">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
