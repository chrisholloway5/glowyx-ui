"use client";

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
} from "glowyx-ui";

const pages = [
  { label: "Installation", section: "Start", href: "#installation" },
  { label: "Project structure", section: "Start", href: "#structure" },
  { label: "Colours and themes", section: "Styling", href: "#themes" },
  { label: "Dark mode", section: "Styling", href: "#dark-mode" },
  { label: "Forms and validation", section: "Guides", href: "#forms" },
  { label: "Right-to-left languages", section: "Guides", href: "#rtl" },
  { label: "Testing", section: "Guides", href: "#testing" },
];

type Page = (typeof pages)[number];

export default function CommandPages() {
  return (
    <Command
      variant="outline"
      className="max-w-md"
      label="Pages of the documentation"
      items={pages}
      itemToKeywords={(page: Page) => [page.section]}
    >
      <CommandInput placeholder="Search the documentation" />
      <CommandList<Page>>
        {(page) => (
          <CommandItem render={<a href={page.href} />}>
            <CommandItemText />
            <span className="ms-auto text-muted-foreground text-xs">{page.section}</span>
          </CommandItem>
        )}
      </CommandList>
      <CommandEmpty>{(query) => `No page is about “${query}”.`}</CommandEmpty>
    </Command>
  );
}
