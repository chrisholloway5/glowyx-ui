import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  NavLevels,
  NavLevelsBack,
  NavLevelsLink,
  NavLevelsList,
  NavLevelsPanel,
  type NavLevelsProps,
  NavLevelsTitle,
  NavLevelsTrigger,
} from "./nav-levels.js";

const Router = (props: ComponentProps<"a">) => <a data-router="" {...props} />;

interface ShopProps extends Partial<NavLevelsProps> {
  /** Without it the level of the chairs isn't there. */
  chairs?: boolean;
}

const Shop = ({ chairs = true, ...props }: ShopProps) => (
  <NavLevels label="Shop" {...props}>
    <NavLevelsPanel>
      <NavLevelsList>
        <NavLevelsLink href="/new">New</NavLevelsLink>
        <NavLevelsTrigger value="/rooms">Rooms</NavLevelsTrigger>
        <NavLevelsTrigger value="nowhere">Nowhere</NavLevelsTrigger>
      </NavLevelsList>
    </NavLevelsPanel>
    <NavLevelsPanel value="/rooms">
      <NavLevelsBack />
      <NavLevelsTitle href="/rooms">Rooms</NavLevelsTitle>
      <NavLevelsList>
        <NavLevelsLink href="/rooms/kitchen">Kitchen</NavLevelsLink>
        <NavLevelsTrigger value="/rooms/chairs">Chairs</NavLevelsTrigger>
      </NavLevelsList>
    </NavLevelsPanel>
    {chairs && (
      <NavLevelsPanel value="/rooms/chairs">
        <NavLevelsBack />
        <NavLevelsTitle>Chairs</NavLevelsTitle>
        <NavLevelsList>
          <NavLevelsLink href="/rooms/chairs/stools" render={<Router />}>
            Stools
          </NavLevelsLink>
        </NavLevelsList>
      </NavLevelsPanel>
    )}
  </NavLevels>
);

/** One that hears what is asked for and doesn't do it, and has a button of its own. */
function Owner({ onValueChange }: Pick<NavLevelsProps, "onValueChange">) {
  const [value, setValue] = useState<string[]>([]);
  return (
    <>
      <button type="button" onClick={() => setValue(["/rooms"])}>
        Go
      </button>
      <Shop value={value} onValueChange={onValueChange} />
    </>
  );
}

/** Among what can be reached: jsdom knows nothing of `inert`. */
const button = (name: string) => {
  const [found, ...others] = screen
    .getAllByRole("button", { name })
    .filter((each) => !each.closest("[inert]"));
  expect(others).toHaveLength(0);
  return found as HTMLElement;
};
const open = () => {
  const [panel, ...others] = document.querySelectorAll<HTMLElement>(
    "[data-slot=nav-levels-panel]:not([inert])",
  );
  expect(others).toHaveLength(0);
  return panel?.textContent;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("NavLevels", () => {
  it("has one named landmark, and names each list after its level", async () => {
    const { container } = render(<Shop defaultValue={["/rooms"]} />);
    expect(screen.getAllByRole("navigation")).toEqual([
      screen.getByRole("navigation", { name: "Shop" }),
    ]);
    expect(screen.getByRole("list", { name: "Rooms" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("goes down and back, and takes the focus along", async () => {
    const onValueChange = vi.fn();
    render(<Shop onValueChange={onValueChange} />);
    expect(open()).toContain("New");
    const rooms = button("Rooms");
    expect(rooms).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById(rooms.getAttribute("aria-controls") ?? "")).toHaveTextContent(
      "Kitchen",
    );
    await userEvent.click(rooms);
    expect(open()).toContain("Kitchen");
    expect(button("Back to Shop")).toHaveFocus();
    expect(button("Back to Shop")).toHaveAccessibleDescription("Rooms");
    await userEvent.click(button("Chairs"));
    expect(button("Back to Rooms")).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith(
      ["/rooms", "/rooms/chairs"],
      expect.objectContaining({ reason: "trigger-press" }),
    );
    await userEvent.keyboard("{Enter}");
    expect(button("Chairs")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(button("Rooms")).toHaveFocus();
    expect(open()).toContain("New");
    expect(onValueChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: "escape-key" }),
    );
  });

  it("leaves Escape to what is around it", async () => {
    render(
      <div role="dialog" aria-label="Menu">
        <Shop defaultValue={["/rooms"]} />
      </div>,
    );
    button("Back to Shop").focus();
    await userEvent.keyboard("{Escape}");
    expect(open()).toContain("Kitchen");
  });

  it("leaves Escape to a native dialog, and to an input method", () => {
    const { unmount } = render(
      <dialog open>
        <Shop defaultValue={["/rooms"]} />
      </dialog>,
    );
    fireEvent.keyDown(button("Back to Shop"), { key: "Escape" });
    expect(open()).toContain("Kitchen");
    unmount();
    render(<Shop defaultValue={["/rooms"]} />);
    fireEvent.keyDown(button("Back to Shop"), { key: "Escape", isComposing: true });
    expect(open()).toContain("Kitchen");
    fireEvent.keyDown(button("Back to Shop"), { key: "Escape" });
    expect(open()).toContain("New");
  });

  it("does what its owner says, and leaves the focus alone when it is elsewhere", async () => {
    const onValueChange = vi.fn();
    render(<Owner onValueChange={onValueChange} />);
    await userEvent.click(button("Rooms"));
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(open()).toContain("New");
    await userEvent.click(button("Go"));
    expect(open()).toContain("Kitchen");
    expect(button("Go")).toHaveFocus();
  });

  it("falls back to the level above when one is gone", () => {
    const { rerender } = render(<Shop defaultValue={["/rooms", "/rooms/chairs"]} />);
    expect(open()).toContain("Stools");
    rerender(<Shop chairs={false} />);
    expect(open()).toContain("Kitchen");
  });

  it("warns of a trigger without a panel, and stays", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Shop />);
    await userEvent.click(button("Nowhere"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('value="nowhere"'));
    expect(open()).toContain("New");
  });

  it("has every link in the server's HTML, with the level open that the value names", () => {
    const html = renderToString(<Shop defaultValue={["/rooms"]} />);
    for (const href of ["/new", "/rooms/kitchen", "/rooms/chairs/stools"]) {
      expect(html).toContain(`href="${href}"`);
    }
    document.body.innerHTML = html;
    expect(open()).toContain("Kitchen");
    expect(open()).toContain("Back to Shop");
    document.body.innerHTML = "";
  });

  it("marks the current page and the way to it", () => {
    render(<Shop path="/rooms/chairs/stools" />);
    const marked = [...document.querySelectorAll("[aria-current]")];
    expect(marked.map((each) => [each.textContent, each.getAttribute("aria-current")])).toEqual([
      ["Rooms", "true"],
      ["Chairs", "true"],
      ["Stools", "page"],
    ]);
  });

  it("says the way back in your words", () => {
    render(
      <NavLevels label="Winkel" defaultValue={["a"]} backLabel={(title) => `Terug naar ${title}`}>
        <NavLevelsPanel>
          <NavLevelsTitle>Alles</NavLevelsTitle>
        </NavLevelsPanel>
        <NavLevelsPanel value="a">
          <NavLevelsBack />
          <NavLevelsBack>Hoofdmenu</NavLevelsBack>
        </NavLevelsPanel>
      </NavLevels>,
    );
    expect(button("Terug naar Alles")).toBeInTheDocument();
    expect(button("Hoofdmenu")).toBeInTheDocument();
  });

  it("gives the back button an empty name when the level above has none", () => {
    const backLabel = vi.fn((title: string) => (title ? `Back to ${title}` : "Back"));
    render(
      <NavLevels label="Shop" defaultValue={["b", "c"]} backLabel={backLabel}>
        <NavLevelsPanel>
          <NavLevelsList>
            <NavLevelsTrigger value="b">B</NavLevelsTrigger>
          </NavLevelsList>
        </NavLevelsPanel>
        <NavLevelsPanel value="b">
          <NavLevelsList>
            <NavLevelsTrigger value="c">C</NavLevelsTrigger>
          </NavLevelsList>
        </NavLevelsPanel>
        <NavLevelsPanel value="c">
          <NavLevelsBack />
        </NavLevelsPanel>
      </NavLevels>,
    );
    // The level above has no NavLevelsTitle, so the back button is told "" and says only "Back".
    expect(backLabel).toHaveBeenCalledWith("");
    expect(button("Back")).toBeInTheDocument();
  });

  it("draws bare rows in list items of your own", () => {
    render(
      <NavLevels label="Shop">
        <NavLevelsPanel>
          <ul>
            <li data-testid="mine">
              <NavLevelsLink href="/new">New</NavLevelsLink>
            </li>
          </ul>
        </NavLevelsPanel>
      </NavLevels>,
    );
    expect(screen.getByTestId("mine").firstElementChild?.tagName).toBe("A");
  });
});
