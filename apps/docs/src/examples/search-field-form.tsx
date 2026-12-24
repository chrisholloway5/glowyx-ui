import { Button, SearchField } from "glowyx-ui";

export default function SearchFieldForm() {
  return (
    <search className="w-full max-w-md">
      {/* Goes to /search?q=… also before any script has loaded. */}
      <form action="/search" className="flex gap-2">
        <SearchField name="q" required aria-label="Search recipes" placeholder="Recipes" />
        <Button type="submit">Search</Button>
      </form>
    </search>
  );
}
