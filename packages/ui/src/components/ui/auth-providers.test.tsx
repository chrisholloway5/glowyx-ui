import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AuthProviders } from "./auth-providers.js";

const named = (...names: string[]) => names.map((name) => ({ id: name.toLowerCase(), name }));
const buttons = () => screen.getAllByRole("button").map(({ textContent }) => textContent);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const comeBack = () => {
  const event = new Event("pageshow");
  Object.defineProperty(event, "persisted", { value: true });
  fireEvent(window, event);
};

describe("AuthProviders", () => {
  it("names each by its sentence, in both layouts", () => {
    const providers = named("Northpass", "Keyring");
    const { rerender } = render(<AuthProviders providers={providers} lastUsed="keyring" />);
    const names = () => [button(/Continue with Northpass$/), button(/^Continue with Keyring Last/)];
    expect(names()).toHaveLength(2);
    rerender(<AuthProviders providers={providers} lastUsed="keyring" layout="grid" />);
    expect(names()).toHaveLength(2);
    expect(screen.getByRole("group", { name: "Accounts you can continue with" })).toBeVisible();
  });

  it("is a link with an href, before any script", () => {
    const html = renderToStaticMarkup(
      <AuthProviders providers={[{ id: "a", name: "Northpass", href: "/go/northpass" }]} />,
    );
    expect(html).toContain('href="/go/northpass"');
    expect(html).not.toContain("<button");
  });

  it("puts the last used one first at the start, and moves nothing later", () => {
    const providers = named("A", "B", "C");
    const { unmount } = render(<AuthProviders providers={providers} lastUsed="c" />);
    expect(buttons()[0]).toContain("Continue with C");
    unmount();
    const { rerender } = render(<AuthProviders providers={providers} />);
    rerender(<AuthProviders providers={providers} lastUsed="c" />);
    expect(buttons()[0]).toContain("Continue with A");
    expect(button("Continue with C Last used")).toBeInTheDocument();
  });

  it("hides the rest behind a button with their number, and goes on with the focus", async () => {
    render(<AuthProviders providers={named("A", "B", "C", "D", "E", "F")} />);
    expect(buttons()).toHaveLength(5);
    await userEvent.click(button("2 more ways"));
    expect(buttons()).toHaveLength(6);
    expect(button("Continue with E")).toHaveFocus();
  });

  it("hides no single one, whose room the button would take", () => {
    const { container, rerender } = render(
      <AuthProviders providers={named("A", "B", "C")} limit={2} />,
    );
    expect(buttons()).toHaveLength(3);
    rerender(<AuthProviders providers={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("makes the pressed one busy, leaves the others, and forgets it on coming back", async () => {
    const onProviderSelect = vi.fn();
    render(
      <StrictMode>
        <AuthProviders providers={named("A", "B")} onProviderSelect={onProviderSelect} />
      </StrictMode>,
    );
    await userEvent.click(button("Continue with A"));
    expect(onProviderSelect.mock.calls).toEqual([["a"]]);
    expect(button("Continue with A")).toHaveAttribute("aria-busy", "true");
    expect(button("Continue with A")).toHaveFocus();
    await userEvent.click(button("Continue with A"));
    expect(onProviderSelect).toHaveBeenCalledTimes(1);
    await userEvent.click(button("Continue with B"));
    expect(onProviderSelect).toHaveBeenLastCalledWith("b");
    expect(button("Continue with A")).not.toHaveAttribute("aria-busy");
    expect(button("Continue with B")).toHaveAttribute("aria-busy", "true");
    comeBack();
    expect(button("Continue with B")).not.toHaveAttribute("aria-busy");
  });

  it("is busy for as long as a promise, and only the last press counts", async () => {
    const ends = new Map<string, () => void>();
    render(
      <AuthProviders
        providers={named("A", "B")}
        onProviderSelect={(id) => new Promise<void>((end) => ends.set(id, end))}
      />,
    );
    await userEvent.click(button("Continue with A"));
    await userEvent.click(button("Continue with B"));
    ends.get("a")?.();
    await Promise.resolve();
    expect(button("Continue with B")).toHaveAttribute("aria-busy", "true");
    ends.get("b")?.();
    await waitFor(() => expect(button("Continue with B")).not.toHaveAttribute("aria-busy"));
  });

  it("goes by pendingId when there is one", async () => {
    const props = { providers: named("A", "B"), onProviderSelect: () => {} };
    const { rerender } = render(<AuthProviders {...props} pendingId="b" />);
    expect(button("Continue with B")).toHaveAttribute("aria-busy", "true");
    rerender(<AuthProviders {...props} pendingId={null} />);
    await userEvent.click(button("Continue with A"));
    expect(button("Continue with A")).not.toHaveAttribute("aria-busy");
  });
});
