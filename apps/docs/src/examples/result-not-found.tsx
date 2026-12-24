"use client";

import {
  Button,
  Input,
  Link,
  Result,
  ResultActions,
  ResultDescription,
  ResultIcon,
  ResultTitle,
} from "glowyx-ui";

export default function ResultNotFound() {
  return (
    <Result status="not-found" statusLabel={null}>
      <ResultIcon />
      <ResultTitle render={<h2 />}>We can't find this page</ResultTitle>
      <ResultDescription>
        It may have moved, or the address has a typing mistake. Search for it instead.
      </ResultDescription>
      <ResultActions className="w-full">
        <search className="w-full max-w-sm">
          <form className="flex gap-2" onSubmit={(event) => event.preventDefault()}>
            <Input type="search" name="q" aria-label="Search the site" className="min-w-0 flex-1" />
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
