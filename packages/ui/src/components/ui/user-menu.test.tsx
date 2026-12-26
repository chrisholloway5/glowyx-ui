import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { NavCollapsedContext } from "../../lib/nav-collapsed.js";
import { MenuItem, MenuSeparator } from "./menu.js";
import {
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  type UserMenuProps,
  UserMenuSignOut,
  type UserMenuSignOutProps,
  UserMenuTheme,
  type UserMenuThemeProps,
  UserMenuTrigger,
  type UserMenuTriggerProps,
} from "./user-menu.js";

const ada = { name: "Ada Berg", email: "ada.berg@example.com" };

const trigger = () => screen.getByRole("button");
const slot = (name: string, inside: ParentNode = document) =>
  inside.querySelector<HTMLElement>(`[data-slot=${name}]`);
const signOut = (name = "Sign out") => screen.findByRole("menuitem", { name });
const openMenu = async () => {
  await userEvent.click(trigger());
  return screen.findByRole("menu");
};

interface DemoProps extends Partial<UserMenuProps> {
  trigger?: UserMenuTriggerProps | undefined;
  onSignOut?: UserMenuSignOutProps["onSignOut"] | undefined;
  onError?: UserMenuSignOutProps["onError"] | undefined;
  children?: ReactNode;
}

function Demo({ trigger, onSignOut = () => {}, onError, children, ...props }: DemoProps) {
  return (
    <UserMenu {...ada} {...props}>
      <UserMenuTrigger {...trigger} />
      <UserMenuContent>
        <UserMenuHeader />
        <MenuSeparator />
        <MenuItem>Profile</MenuItem>
        {children}
        <MenuSeparator />
        <UserMenuSignOut onSignOut={onSignOut} onError={onError} />
      </UserMenuContent>
    </UserMenu>
  );
}

function WithTheme(props: Partial<UserMenuThemeProps>) {
  const [theme, setTheme] = useState<UserMenuThemeProps["value"]>("light");
  return (
    <Demo>
      <UserMenuTheme value={theme} onValueChange={setTheme} {...props} />
    </Demo>
  );
}

/** An app that shows another button once nobody is signed in. */
function App({ done }: { done: Promise<void> }) {
  const [user, setUser] = useState(true);
  if (!user) return <button type="button">Sign in</button>;
  return <Demo onSignOut={() => done.then(() => setUser(false))} />;
}

/** A promise that the test settles. */
function later() {
  let resolve = () => {};
  let reject = (_error: unknown) => {};
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("UserMenuTrigger", () => {
  it("is named after the person, and says what it is", () => {
    render(<Demo />);
    expect(trigger()).toHaveAccessibleName("Account: Ada Berg");
    expect(trigger()).toHaveAttribute("aria-haspopup", "menu");
    expect(slot("avatar-fallback")).toHaveTextContent("AB");
  });

  it("puts the address in the place of a missing name, and the label in the place of both", () => {
    const { rerender } = render(<Demo name={null} />);
    expect(trigger()).toHaveAccessibleName("Account: ada.berg@example.com");
    // The letters of a person, not of a mail server.
    expect(slot("avatar-fallback")).toHaveTextContent("AB");
    rerender(<Demo name=" " email={undefined} />);
    expect(trigger()).toHaveAccessibleName("Account");
    expect(slot("avatar-person")).toBeInTheDocument();
    rerender(<Demo name={undefined} email={null} label="Konto" />);
    expect(trigger()).toHaveAccessibleName("Konto");
    rerender(<Demo label="Konto" />);
    expect(trigger()).toHaveAccessibleName("Konto: Ada Berg");
  });

  it("shows both lines as a row, with the end of a long address kept", () => {
    render(<Demo trigger={{ variant: "row" }} />);
    expect(trigger()).toHaveAccessibleName("Account: Ada Berg ada.berg@example.com");
    expect(slot("user-menu-name")).toHaveTextContent("Ada Berg");
    const address = slot("user-menu-email");
    expect(address).toHaveAttribute("title", "ada.berg@example.com");
    // Cut from the "@" on.
    expect(address?.querySelector("[data-tail]")).toHaveAttribute("data-tail", "@example.com");
  });

  it("doesn't write an address twice", () => {
    render(<Demo name="" trigger={{ variant: "row" }} />);
    expect(trigger()).toHaveAccessibleName("Account: ada.berg@example.com");
  });

  it("says what a mark means after the name", () => {
    render(<Demo mark={<span className="bg-success" />} markLabel="Online" />);
    expect(trigger()).toHaveAccessibleName("Account: Ada Berg, Online");
  });

  it("folds with the sidebar around it, unless told otherwise, and keeps the name", () => {
    const row = { variant: "row" } as const;
    const inSidebar = (props: UserMenuTriggerProps) => (
      <NavCollapsedContext.Provider value={true}>
        <Demo trigger={props} />
      </NavCollapsedContext.Provider>
    );
    const { rerender } = render(inSidebar(row));
    expect(trigger()).toHaveAttribute("data-collapsed");
    expect(slot("user-menu-email")).toBeNull();
    expect(trigger()).toHaveAccessibleName("Account: Ada Berg");
    const picture = slot("avatar");
    rerender(inSidebar({ ...row, collapsed: false }));
    expect(trigger()).not.toHaveAttribute("data-collapsed");
    expect(slot("user-menu-email")).toBeInTheDocument();
    // The same picture, which would else be loaded and faded in anew.
    expect(slot("avatar")).toBe(picture);
  });

  it("is a grey shape out of use while nobody knows who is signed in", async () => {
    const { rerender } = render(<Demo loading />);
    expect(trigger()).toBeDisabled();
    expect(trigger()).toHaveAttribute("aria-busy", "true");
    expect(trigger()).toHaveAccessibleName("Account");
    expect(slot("skeleton")).toBeInTheDocument();
    expect(slot("avatar")).toBeNull();
    await userEvent.click(trigger());
    expect(screen.queryByRole("menu")).toBeNull();
    rerender(<Demo />);
    expect(trigger()).toBeEnabled();
    expect(trigger()).not.toHaveAttribute("aria-busy");
    expect(slot("skeleton")).toBeNull();
  });

  it("takes a ref, classes and attributes", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Demo trigger={{ ref, className: "ms-4", title: "Yours" }} />);
    expect(ref.current).toBe(trigger());
    expect(trigger()).toHaveClass("ms-4");
    expect(trigger()).toHaveAttribute("title", "Yours");
    expect(trigger()).toHaveAttribute("data-slot", "user-menu-trigger");
    expect(trigger()).toHaveAttribute("data-size", "md");
    expect(trigger()).toHaveAttribute("data-variant", "avatar");
  });
});

describe("UserMenuContent and UserMenuHeader", () => {
  it("names the group of entries with the person, and is no entry itself", async () => {
    render(<Demo />);
    const menu = await openMenu();
    const group = within(menu).getByRole("group", { name: "Ada Berg ada.berg@example.com" });
    expect(within(group).getAllByRole("menuitem")).toHaveLength(2);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(trigger()).toHaveFocus();
  });

  it("cuts a long address in its middle, and has the whole in a title", async () => {
    const email = "a.very.long.name.that.nobody.can.type@accounts.team-north.example.com";
    render(<Demo email={email} />);
    const header = slot("user-menu-header", await openMenu()) as HTMLElement;
    const address = slot("user-menu-email", header);
    expect(address).toHaveAttribute("title", email);
    const cut = address?.querySelector("[data-head]");
    // No more of a long ending than leaves room for a beginning.
    expect(cut).toHaveAttribute("data-tail", "orth.example.com");
    expect(cut?.getAttribute("data-head")).toBe(email.slice(0, -16));
  });

  it("takes something more at its end, and shows the label when nobody is known", async () => {
    render(
      <UserMenu open label="Konto">
        <UserMenuTrigger />
        <UserMenuContent>
          <UserMenuHeader>Pro</UserMenuHeader>
        </UserMenuContent>
      </UserMenu>,
    );
    expect(await screen.findByRole("group")).toHaveAccessibleName("Konto Pro");
  });
});

describe("UserMenuTheme", () => {
  const choice = (name: string) => screen.findByRole("menuitemradio", { name });

  it("changes the theme at once and leaves the menu open", async () => {
    render(<WithTheme />);
    await openMenu();
    expect(screen.getByRole("group", { name: "Theme" })).toBeInTheDocument();
    expect(await choice("Light")).toBeChecked();
    await userEvent.click(await choice("Dark"));
    expect(await choice("Dark")).toBeChecked();
    expect(await choice("Light")).not.toBeChecked();
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("hands on the choice that was pressed, and calls nothing for the same one", async () => {
    const onValueChange = vi.fn<UserMenuThemeProps["onValueChange"]>();
    render(<WithTheme value="dark" onValueChange={onValueChange} />);
    await openMenu();
    await userEvent.click(await choice("Dark"));
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(await choice("System"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.lastCall?.[0]).toBe("system");
    expect(onValueChange.mock.lastCall?.[1].trigger).toBe(await choice("System"));
    // It shows what its owner says.
    expect(await choice("Dark")).toBeChecked();
  });

  it("marks nothing while the choice isn't known", async () => {
    render(<WithTheme value={undefined} />);
    await openMenu();
    for (const name of ["Light", "Dark", "System"]) expect(await choice(name)).not.toBeChecked();
  });

  it("is walked by the arrows down, and sideways within the row", async () => {
    render(<WithTheme />);
    trigger().focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Profile" })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    expect(await choice("Light")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(await choice("Dark")).toHaveFocus();
    expect(await choice("Dark")).toHaveAttribute("data-highlighted");
    expect(await choice("Light")).not.toHaveAttribute("data-highlighted");
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(await choice("Light")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(await choice("System")).toHaveFocus();
    // The list goes on from there.
    await userEvent.keyboard("{ArrowDown}");
    expect(await signOut()).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}{Enter}");
    expect(await choice("System")).toBeChecked();
    expect(await choice("System")).toHaveFocus();
  });

  it("turns the sideways arrows round from right to left", async () => {
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <Demo open>
          <UserMenuTheme value="light" onValueChange={() => {}} style={{ direction: "rtl" }} />
        </Demo>
      </div>,
    );
    (await choice("Light")).focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(await choice("Dark")).toHaveFocus();
  });

  it("speaks another language", async () => {
    render(<WithTheme label="Design" labels={{ light: "Hell", dark: "Dunkel" }} />);
    await openMenu();
    expect(screen.getByRole("group", { name: "Design" })).toBeInTheDocument();
    expect(await choice("Hell")).toBeInTheDocument();
    expect(await choice("System")).toBeInTheDocument();
  });
});

describe("UserMenuSignOut", () => {
  it("signs out and closes the menu", async () => {
    const onSignOut = vi.fn();
    render(<Demo onSignOut={onSignOut} />);
    await openMenu();
    await userEvent.click(await signOut());
    expect(onSignOut).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(trigger()).toHaveFocus();
  });

  it("stays open and busy until the promise ends, and can't be sent twice", async () => {
    const run = later();
    const onSignOut = vi.fn(() => run.promise);
    render(<Demo onSignOut={onSignOut} />);
    await openMenu();
    await userEvent.click(await signOut());
    const item = await signOut("Signing out");
    expect(item).toHaveAttribute("aria-busy", "true");
    expect(item).toHaveAttribute("aria-disabled", "true");
    expect(slot("spinner", item)).toBeInTheDocument();
    await waitFor(() => expect(within(item).getByRole("status")).toHaveTextContent("Signing out"));
    await userEvent.click(item);
    await userEvent.keyboard("{Enter}");
    expect(onSignOut).toHaveBeenCalledTimes(1);
    await act(async () => run.resolve());
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("goes on when the menu is closed meanwhile, and says so when it is opened again", async () => {
    const run = later();
    const onOpenChange = vi.fn();
    render(<Demo onSignOut={() => run.promise} onOpenChange={onOpenChange} />);
    await openMenu();
    await userEvent.click(await signOut());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await openMenu();
    expect(await signOut("Signing out")).toHaveAttribute("aria-busy", "true");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    onOpenChange.mockClear();
    await act(async () => run.resolve());
    // It is closed already.
    expect(onOpenChange).not.toHaveBeenCalled();
    await openMenu();
    expect(await signOut()).not.toHaveAttribute("aria-busy");
  });

  it("stays open after a failure, hands the error on and can be tried again", async () => {
    const problem = new Error("offline");
    const onError = vi.fn();
    const onSignOut = vi.fn(() => Promise.reject(problem));
    render(<Demo onSignOut={onSignOut} onError={onError} />);
    await openMenu();
    await userEvent.click(await signOut());
    await waitFor(() => expect(onError).toHaveBeenCalledWith(problem));
    const item = await signOut();
    expect(item).not.toHaveAttribute("aria-busy");
    expect(item).toHaveFocus();
    await userEvent.click(item);
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(2));
    expect(onSignOut).toHaveBeenCalledTimes(2);
  });

  it("writes a failure that nobody takes to the console", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Demo onSignOut={() => Promise.reject(new Error("offline"))} />);
    await openMenu();
    await userEvent.click(await signOut());
    await waitFor(() => expect(error).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("asks its owner before it closes, and can be held back by an onClick", async () => {
    const onSignOut = vi.fn();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Demo open onOpenChange={onOpenChange} onSignOut={onSignOut} />);
    await userEvent.click(await signOut());
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything()));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    onSignOut.mockClear();
    rerender(
      <UserMenu open>
        <UserMenuTrigger />
        <UserMenuContent>
          <UserMenuSignOut onClick={(event) => event.preventDefault()} onSignOut={onSignOut}>
            Leave
          </UserMenuSignOut>
        </UserMenuContent>
      </UserMenu>,
    );
    await userEvent.click(await signOut("Leave"));
    expect(onSignOut).not.toHaveBeenCalled();
  });

  it("survives the page that takes the menu away once nobody is signed in", async () => {
    const run = later();
    render(<App done={run.promise} />);
    await openMenu();
    await userEvent.click(await signOut());
    await act(async () => run.resolve());
    expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("UserMenu", () => {
  it("wakes up from the server's page without a warning, signed in or not yet known", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = (
      <StrictMode>
        <Demo trigger={{ variant: "row" }} />
        <Demo loading />
      </StrictMode>
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(page);
    expect(container.querySelectorAll("button")).toHaveLength(2);
    const root = await act(async () => hydrateRoot(container, page));
    expect(error).not.toHaveBeenCalled();
    await act(async () => root.unmount());
    container.remove();
  });

  it("has no accessibility violations: closed, open, signing out and loading", async () => {
    const run = later();
    const { container, rerender } = render(
      <Demo onSignOut={() => run.promise} mark={3} markLabel={(count) => `${count} unread`}>
        <UserMenuTheme value="system" onValueChange={() => {}} />
      </Demo>,
    );
    await expectNoA11yViolations(container);
    await openMenu();
    await expectNoA11yViolations(document.body);
    await userEvent.click(await signOut());
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Signing out"));
    await expectNoA11yViolations(document.body);
    await act(async () => run.resolve());
    rerender(<Demo loading trigger={{ variant: "row" }} />);
    await expectNoA11yViolations(container);
  });
});
