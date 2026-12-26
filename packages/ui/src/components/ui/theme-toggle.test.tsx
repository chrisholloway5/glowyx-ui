import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  type ThemeChangeDetails,
  ThemeMenu,
  type ThemeMenuProps,
  ThemeToggle,
  type ThemeToggleProps,
} from "./theme-toggle.js";

const button = (name = "Dark theme") => screen.getByRole("button", { name });
const item = (name: string) => screen.findByRole("menuitemradio", { name });
/** Which drawing the icon of an element shows: `null` while it follows the page. */
const icon = (element: Element) => {
  const { on, off } =
    element.querySelector<SVGElement>("[data-slot=theme-icon]")?.dataset ?? ({} as DOMStringMap);
  if (on !== undefined) return "dark";
  if (off !== undefined) return "light";
  return element.querySelector("[data-slot=theme-icon-system]") ? "system" : null;
};

function Owned(props: ThemeToggleProps) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  return <ThemeToggle {...props} value={theme} onValueChange={setTheme} />;
}

function OwnedMenu(props: ThemeMenuProps) {
  const [theme, setTheme] = useState<ThemeMenuProps["value"]>("dark");
  return <ThemeMenu {...props} value={theme} onValueChange={setTheme} />;
}

describe("ThemeToggle", () => {
  it("keeps its name in both themes and says which it is", async () => {
    render(<Owned />);
    expect(button()).toHaveAttribute("aria-pressed", "false");
    expect(icon(button())).toBe("light");
    await userEvent.click(button());
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(icon(button())).toBe("dark");
    await userEvent.keyboard(" ");
    expect(button()).toHaveAttribute("aria-pressed", "false");
  });

  it("asks for the other theme, with the button, and leaves the owner's value", async () => {
    const onValueChange = vi.fn<NonNullable<ThemeToggleProps["onValueChange"]>>();
    render(<ThemeToggle value="dark" onValueChange={onValueChange} />);
    await userEvent.click(button());
    await userEvent.click(button());
    expect(onValueChange.mock.calls.map(([theme]) => theme)).toEqual(["light", "light"]);
    expect(onValueChange.mock.lastCall?.[1].trigger).toBe(button());
    expect(onValueChange.mock.lastCall?.[1].event.type).toBe("click");
    expect(button()).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps the theme itself from defaultValue, unless the change is cancelled", async () => {
    let refuse = true;
    const onValueChange = (_: string, details: ThemeChangeDetails) => {
      if (refuse) details.cancel();
    };
    render(<ThemeToggle defaultValue="light" onValueChange={onValueChange} />);
    await userEvent.click(button());
    expect(button()).toHaveAttribute("aria-pressed", "false");
    refuse = false;
    await userEvent.click(button());
    expect(button()).toHaveAttribute("aria-pressed", "true");
  });

  it("says no state while the theme isn't known, and asks for the opposite of the page", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ThemeToggle value={undefined} onValueChange={onValueChange} />);
    expect(button()).not.toHaveAttribute("aria-pressed");
    expect(icon(button())).toBeNull();
    await userEvent.click(button());
    expect(onValueChange).toHaveBeenLastCalledWith("dark", expect.anything());
    // It keeps nothing that its owner didn't take up.
    expect(button()).not.toHaveAttribute("aria-pressed");

    rerender(
      <div className="dark">
        <ThemeToggle onValueChange={onValueChange} />
      </div>,
    );
    await userEvent.click(button());
    expect(onValueChange).toHaveBeenLastCalledWith("light", expect.anything());
  });

  it("shows its label as a tooltip, or beside the icon", async () => {
    const { rerender } = render(<ThemeToggle value="light" label="Dunkles Design" />);
    await userEvent.tab();
    const tooltip = () => document.querySelector("[data-slot=tooltip-content]");
    await waitFor(() => expect(tooltip()).toHaveTextContent("Dunkles Design"));
    rerender(<ThemeToggle value="light" label="Dunkles Design" showLabel shape="square" />);
    expect(button("Dunkles Design")).toHaveTextContent("Dunkles Design");
    expect(button("Dunkles Design")).not.toHaveAttribute("aria-label");
    expect(tooltip()).toBeNull();
  });

  it("does nothing when it is disabled or its press is prevented", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ThemeToggle disabled onValueChange={onValueChange} />);
    await userEvent.click(button());
    rerender(
      <ThemeToggle onClick={(event) => event.preventDefault()} onValueChange={onValueChange} />,
    );
    await userEvent.click(button());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("passes on its ref, its classes and the rest", () => {
    const ref = createRef<HTMLElement>();
    render(<ThemeToggle ref={ref} className="ms-auto" id="theme" showLabel />);
    expect(ref.current).toBe(button());
    expect(button()).toHaveClass("ms-auto");
    expect(button()).toHaveAttribute("id", "theme");
    expect(button()).toHaveAttribute("data-slot", "theme-toggle");
  });
});

describe("ThemeMenu", () => {
  it("marks the present choice, and closes with the focus back on the button", async () => {
    render(<OwnedMenu />);
    await userEvent.click(button("Theme"));
    const rows = await screen.findAllByRole("menuitemradio");
    expect(rows.map(icon)).toEqual(["light", "dark", "system"]);
    expect(await item("Dark")).toBeChecked();
    expect(await item("System")).not.toBeChecked();
    await userEvent.click(await item("System"));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(button("Theme")).toHaveFocus();
    expect(icon(button("Theme"))).toBe("system");
  });

  it("is worked by the keys", async () => {
    render(<OwnedMenu />);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await waitFor(() =>
      expect(screen.getByRole("menuitemradio", { name: "System" })).toHaveFocus(),
    );
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(icon(button("Theme"))).toBe("system");
  });

  it("calls for another choice only, and gives the button and not the entry", async () => {
    const ref = createRef<HTMLElement>();
    const onValueChange = vi.fn<NonNullable<ThemeMenuProps["onValueChange"]>>();
    render(<ThemeMenu ref={ref} value="light" onValueChange={onValueChange} />);
    await userEvent.click(button("Theme"));
    await userEvent.click(await item("Light"));
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await userEvent.click(button("Theme"));
    await userEvent.click(await item("Dark"));
    expect(onValueChange).toHaveBeenCalledOnce();
    const [theme, details] = onValueChange.mock.lastCall ?? [];
    expect(theme).toBe("dark");
    expect(details?.trigger).toBe(button("Theme"));
    expect(ref.current).toBe(button("Theme"));
    expect(icon(button("Theme"))).toBe("light");
  });

  it("keeps the choice itself from defaultValue", async () => {
    render(<ThemeMenu defaultValue="system" />);
    await userEvent.click(button("Theme"));
    await userEvent.click(await item("Light"));
    expect(icon(button("Theme"))).toBe("light");
  });

  it("marks nothing while the choice isn't known", async () => {
    render(<ThemeMenu defaultOpen />);
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    for (const each of screen.getAllByRole("menuitemradio")) expect(each).not.toBeChecked();
  });

  it("takes other words, and those left out stay English", async () => {
    render(<ThemeMenu label="Design" labels={{ light: "Hell", dark: "Dunkel" }} defaultOpen />);
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    expect(screen.getAllByRole("menuitemradio").map((each) => each.textContent)).toEqual([
      "Hell",
      "Dunkel",
      "System",
    ]);
  });

  it("doesn't open when it is disabled", async () => {
    render(<ThemeMenu disabled showLabel />);
    expect(button("Theme")).toBeDisabled();
    await userEvent.click(button("Theme"));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("has no violations, open or closed", async () => {
    render(
      <main>
        <ThemeToggle value="dark" />
        <ThemeMenu value="system" defaultOpen />
      </main>,
    );
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    await expectNoA11yViolations(document.body);
  });
});

describe("on a server", () => {
  const roots: { unmount: () => void }[] = [];
  afterEach(() => {
    act(() => {
      for (const root of roots.splice(0)) root.unmount();
    });
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  // As with a theme package: it reads the browser's storage in its first render there.
  it.each([
    ["ThemeToggle", ThemeToggle, "dark"],
    ["ThemeMenu", ThemeMenu, "dark"],
  ] as const)(
    "%s takes over without a warning when only the browser knows the theme",
    (_, Part, theme) => {
      const error = vi.spyOn(console, "error");
      const box = document.createElement("div");
      box.innerHTML = renderToString(
        <StrictMode>
          <Part value={undefined} />
        </StrictMode>,
      );
      document.body.append(box);
      expect(box.querySelector("button")).not.toHaveAttribute("aria-pressed");
      expect(icon(box)).toBeNull();
      act(() => {
        roots.push(
          hydrateRoot(
            box,
            <StrictMode>
              <Part value={theme} />
            </StrictMode>,
          ),
        );
      });
      expect(icon(box)).toBe("dark");
      expect(error).not.toHaveBeenCalled();
    },
  );
});
