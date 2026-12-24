import { fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, useMemo, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MotionScopeContext, useMotionScope } from "./use-motion-scope.js";

/** A provider as the context asks for: paused when it, or one around it, is. */
function Scope({ name, children }: { name: string; children: ReactNode }) {
  const outer = useMotionScope();
  const [own, setPaused] = useState(false);
  const paused = own || outer?.paused === true;
  const value = useMemo(() => ({ paused, setPaused }), [paused]);
  return (
    <MotionScopeContext.Provider value={value}>
      <button type="button" onClick={() => setPaused(!own)}>
        {name}
      </button>
      {children}
    </MotionScopeContext.Provider>
  );
}

function Effect() {
  const scope = useMotionScope();
  return <p>{scope === null ? "no scope" : scope.paused ? "still" : "moving"}</p>;
}

function Stop() {
  const scope = useMotionScope();
  return (
    <button type="button" onClick={() => scope?.setPaused(true)}>
      Stop
    </button>
  );
}

describe("useMotionScope", () => {
  it("is null without a scope", () => {
    render(<Effect />);
    expect(screen.getByText("no scope")).toBeInTheDocument();
  });

  it("isn't paused on the server", () => {
    const html = renderToString(
      <Scope name="page">
        <Effect />
      </Scope>,
    );
    expect(html).toContain("moving");
  });

  it("stops the inner effect when either of two scopes is paused", () => {
    render(
      <Scope name="page">
        <Scope name="card">
          <Effect />
        </Scope>
      </Scope>,
    );
    const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    const effect = screen.getByText("moving");
    press("page");
    expect(effect).toHaveTextContent("still");
    press("card");
    press("page");
    expect(effect).toHaveTextContent("still");
    press("card");
    expect(effect).toHaveTextContent("moving");
  });

  it("lets something inside ask for a stop", () => {
    render(
      <Scope name="page">
        <Stop />
        <Effect />
      </Scope>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(screen.getByText("still")).toBeInTheDocument();
  });
});
