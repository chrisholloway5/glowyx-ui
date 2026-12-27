"use client";

import { cn } from "cn";
import {
  buttonVariants,
  Link,
  MobileNav,
  MobileNavContent,
  MobileNavFooter,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
} from "glowyx-ui";
import { usePathname } from "next/navigation";
import { addressOf, type Page, pages, site } from "@/content/site";
import { header } from "@/content/words";
import { OpenNow } from "./opening";

const before = [pages.menu, pages.order, pages.evenings];
const after = [pages.way];

/** A long name is written smaller, breaks where it has to, and stays whole on a narrow phone. */
const nameSize = site.name.length > 14 ? "text-xl sm:text-2xl lg:text-3xl" : "text-3xl";

/** The head of every page: the name in the middle, and the lamp hangs from it. */
export function SiteHeader() {
  const path = addressOf(usePathname());
  const isHere = ({ href }: Page) => path.replace(/\/$/, "") === href;
  const linkTo = (page: Page) => (
    <li key={page.href}>
      <Link
        href={page.href}
        variant="quiet"
        tone="default"
        aria-current={isHere(page) ? "page" : undefined}
        className="py-2 text-sm aria-[current=page]:underline aria-[current=page]:underline-offset-8"
      >
        {page.title}
      </Link>
    </li>
  );
  return (
    <header className="relative z-20 print:hidden">
      <nav
        aria-label={header.main}
        className="mx-auto grid min-h-20 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-4 lg:px-6"
      >
        <div>
          <MobileNav path={path}>
            <MobileNavTrigger hideFrom="lg" label={header.menu} />
            <MobileNavContent title={site.name}>
              <MobileNavList label={header.menu}>
                {[pages.home, ...before, pages.book, ...after].map(({ title, href }) => (
                  <MobileNavLink key={href} href={href}>
                    {title}
                  </MobileNavLink>
                ))}
              </MobileNavList>
              <MobileNavFooter>
                <OpenNow />
              </MobileNavFooter>
            </MobileNavContent>
          </MobileNav>
          <ul className="hidden items-center gap-7 lg:flex">{before.map(linkTo)}</ul>
        </div>
        <Link
          href={pages.home.href}
          variant="plain"
          className={cn(
            "text-balance text-center font-serif text-foreground tracking-tight",
            nameSize,
            "leading-none",
          )}
        >
          {site.name}
        </Link>
        <div className="flex items-center justify-end gap-7">
          <ul className="hidden items-center gap-7 lg:flex">{after.map(linkTo)}</ul>
          <a
            href={pages.book.href}
            className={cn(
              buttonVariants({ size: "sm", variant: "outline" }),
              "bg-transparent px-3 sm:px-4 dark:bg-transparent",
            )}
          >
            <span className="sm:hidden">{header.bookShort}</span>
            <span className="hidden sm:inline">{header.book}</span>
          </a>
        </div>
      </nav>
    </header>
  );
}
