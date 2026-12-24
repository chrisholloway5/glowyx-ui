import { Button, Separator, SeparatorLabel, Stack } from "glowyx-ui";
import type { CSSProperties } from "react";
import { createRoot } from "react-dom/client";

const long =
  "Everything below this line was written before you joined the project and may be out of date";

export function LongWords() {
  return (
    <>
      <Separator data-testid="sentence">
        <SeparatorLabel>{long}</SeparatorLabel>
      </Separator>
      <Separator data-testid="word" labelPosition="start">
        <SeparatorLabel>{"w".repeat(80)}</SeparatorLabel>
      </Separator>
      <Separator data-testid="bare word">{"w".repeat(80)}</Separator>
    </>
  );
}

export function Positions() {
  return (
    <>
      <Separator data-testid="start" labelPosition="start" variant="fade">
        <SeparatorLabel>Today</SeparatorLabel>
      </Separator>
      <Separator data-testid="end" labelPosition="end">
        <SeparatorLabel render={<h2>Today</h2>} />
      </Separator>
      <Separator data-testid="bare fade" variant="fade" />
      <Separator data-testid="coloured" style={{ "--border": "rgb(255 0 0)" } as CSSProperties}>
        <SeparatorLabel>New</SeparatorLabel>
      </Separator>
    </>
  );
}

export function Pressed() {
  return (
    <>
      <Separator data-testid="button" className="text-xs">
        <SeparatorLabel render={<button type="button" />}>More</SeparatorLabel>
      </Separator>
      <Separator className="text-xs">
        <SeparatorLabel render={<a href="#page-1" />}>1</SeparatorLabel>
      </Separator>
      <Separator data-testid="Button">
        <SeparatorLabel render={<Button size="sm" />}>Load earlier</SeparatorLabel>
      </Separator>
      <Separator>
        <SeparatorLabel render={<button type="button" disabled />} className="px-4">
          Out of use
        </SeparatorLabel>
      </Separator>
    </>
  );
}

export function InStacks() {
  return (
    <>
      <Stack data-testid="column" align="start">
        <p>One</p>
        <Separator data-testid="across">
          <SeparatorLabel>or</SeparatorLabel>
        </Separator>
      </Stack>
      <Stack data-testid="row" direction="row">
        <p style={{ minHeight: 160 }}>{long}</p>
        <Separator data-testid="down" orientation="vertical">
          <SeparatorLabel>or</SeparatorLabel>
        </Separator>
        <p>{long}</p>
      </Stack>
    </>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <LongWords />
      <Positions />
      <Pressed />
      <InStacks />
    </main>,
  );
}
