import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-border border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-md font-extrabold font-stretch-expanded text-lg tracking-tight focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          Glowyx UI
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm">
          <Link
            href="/docs/getting-started/"
            className="rounded-md px-3 py-2 text-muted-foreground focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            Docs
          </Link>
          <a
            href="https://github.com/chrisholloway5/glowyx-ui"
            className="rounded-md px-3 py-2 text-muted-foreground focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            GitHub
          </a>
        </nav>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
