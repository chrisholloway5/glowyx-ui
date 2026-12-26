import {
  Button,
  Link,
  NotFoundIllustration,
  Result,
  ResultActions,
  ResultDescription,
  ResultIcon,
  ResultTitle,
  SearchField,
} from "glowyx-ui";

export default function ErrorIllustrationsNotFoundPage() {
  return (
    <Result status="not-found" statusLabel={null}>
      <ResultIcon>
        <NotFoundIllustration size="lg" tone="primary" animated />
      </ResultIcon>
      <ResultTitle render={<h2 />}>404: this page isn't here</ResultTitle>
      <ResultDescription>
        The link may be old, or the address has a typing mistake. Search for what you need.
      </ResultDescription>
      <ResultActions className="w-full">
        <search className="w-full max-w-sm">
          {/* Goes to /search?q=… also when no script has loaded. */}
          <form action="/search" className="flex gap-2">
            <SearchField name="q" required aria-label="Search the site" />
            <Button type="submit">Search</Button>
          </form>
        </search>
        <p className="w-full text-sm">
          Or go to the <Link href="#home">front page</Link>.
        </p>
      </ResultActions>
    </Result>
  );
}
