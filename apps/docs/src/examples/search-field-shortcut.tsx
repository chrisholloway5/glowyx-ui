import { Link, SearchField } from "glowyx-ui";

export default function SearchFieldShortcut() {
  return (
    <header className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-border px-4 py-3">
      <strong className="font-semibold">Harbour Museum</strong>
      <nav aria-label="Museum" className="flex gap-4 text-sm">
        <Link href="#visit">Visit</Link>
        <Link href="#tickets">Tickets</Link>
      </nav>
      <search className="ms-auto w-full sm:w-64">
        <SearchField
          size="sm"
          variant="soft"
          shortcut="/"
          aria-label="Search the museum"
          placeholder="Search"
          className="rounded-full"
        />
      </search>
    </header>
  );
}
