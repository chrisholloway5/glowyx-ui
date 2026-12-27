import { act, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, onTestFinished, vi } from "vitest";
import { useEarlyText } from "./use-early-text.js";

function City({ take }: { take: (text: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  useEarlyText(input, ({ value }) => take(value));
  return <input ref={input} defaultValue="Bern" />;
}

/** A page from a server, with what somebody did in it before React came. */
async function wake(typed?: string) {
  const take = vi.fn();
  const page = (
    <StrictMode>
      <City take={take} />
    </StrictMode>
  );
  const root = document.createElement("div");
  root.innerHTML = renderToString(page);
  document.body.append(root);
  onTestFinished(() => root.remove());
  if (typed !== undefined) screen.getByRole<HTMLInputElement>("textbox").value = typed;
  await act(async () => void hydrateRoot(root, page));
  return take;
}

it("gives what was typed before React was there, once", async () => {
  expect((await wake("Berlin")).mock.calls).toEqual([["Berlin"]]);
});

it("gives an emptied field too", async () => {
  expect((await wake("")).mock.calls).toEqual([[""]]);
});

it("says nothing when nobody has typed", async () => {
  expect(await wake()).not.toHaveBeenCalled();
});

it("says nothing in a page that React has drawn itself", () => {
  const take = vi.fn();
  render(<City take={take} />);
  expect(take).not.toHaveBeenCalled();
});
