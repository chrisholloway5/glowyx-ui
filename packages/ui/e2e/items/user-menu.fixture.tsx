import {
  Badge,
  MenuItem,
  MenuLinkItem,
  MenuSeparator,
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  type UserMenuProps,
  UserMenuSignOut,
  UserMenuTheme,
  type UserMenuThemeProps,
  UserMenuTrigger,
  type UserMenuTriggerProps,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const ada = { name: "Ada Berg", email: "ada.berg@example.com" };

async function signOut() {
  const answer = await fetch("/sign-out", { method: "POST" });
  // Not told by its status: a browser writes a failed request into the console.
  if ((await answer.text()) === "refused") throw new Error("refused");
}

interface MineProps extends UserMenuProps {
  trigger?: UserMenuTriggerProps | undefined;
  onSignOut?: (() => Promise<void>) | undefined;
}

function Mine({ trigger, onSignOut = signOut, ...props }: MineProps) {
  const [theme, setTheme] = useState<UserMenuThemeProps["value"]>("light");
  return (
    <UserMenu {...ada} {...props}>
      <UserMenuTrigger {...trigger} />
      <UserMenuContent>
        <UserMenuHeader />
        <MenuSeparator />
        <MenuLinkItem href="#profile">Profile</MenuLinkItem>
        <UserMenuTheme value={theme} onValueChange={setTheme} />
        <MenuItem>Help</MenuItem>
        <MenuSeparator />
        <UserMenuSignOut onSignOut={onSignOut} onError={() => {}} />
      </UserMenuContent>
    </UserMenu>
  );
}

/** A header that ends in the button, and what stands below it. */
function Header({ children }: { children: ReactNode }) {
  return (
    <div style={{ fontFamily: "Arial", padding: 16 }}>
      <header
        data-testid="header"
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
      >
        <a href="#home">Home</a>
        {children}
      </header>
      <p data-testid="below" style={{ margin: 0 }}>
        Below
      </p>
    </div>
  );
}

export function Plain() {
  return (
    <Header>
      <Mine mark={<span className="glowyx bg-success" />} markLabel="Online" />
    </Header>
  );
}

/** The server doesn't know who it is, and the browser finds out a little later. */
function useLate() {
  const [known, setKnown] = useState(false);
  useEffect(() => setKnown(true), []);
  return known;
}

export function Late() {
  return (
    <Header>
      <Mine loading={!useLate()} />
    </Header>
  );
}

export function LateRow() {
  return (
    <Header>
      <div style={{ width: 240 }}>
        <Mine loading={!useLate()} trigger={{ variant: "row" }} />
      </div>
    </Header>
  );
}

/** Signing out leaves a button to sign in, in the same place. */
export function Leaving() {
  const [signedIn, setSignedIn] = useState(true);
  const button = useRef<HTMLButtonElement>(null);
  const leave = async () => {
    await signOut();
    flushSync(() => setSignedIn(false));
    button.current?.focus();
  };
  return (
    <Header>
      {signedIn ? (
        <Mine onSignOut={leave} />
      ) : (
        <button type="button" ref={button}>
          Sign in
        </button>
      )}
    </Header>
  );
}

function Shop(props: UserMenuProps) {
  return (
    <SidebarProvider style={{ fontFamily: "Arial" }}>
      <Sidebar label="Shop" folds="icons">
        <SidebarContent>
          <NavList label="Pages">
            <NavListItem>
              <NavListLink href="#orders">
                <NavListIcon>
                  <svg aria-hidden="true" viewBox="0 0 24 24" />
                </NavListIcon>
                Orders
              </NavListLink>
            </NavListItem>
          </NavList>
        </SidebarContent>
        <SidebarFooter>
          <Mine {...props} trigger={{ variant: "row" }} />
        </SidebarFooter>
      </Sidebar>
      <main style={{ flex: 1, minWidth: 0 }}>
        <SidebarTrigger />
      </main>
    </SidebarProvider>
  );
}

export function InSidebar() {
  return <Shop />;
}

const wide = "W".repeat(40);

/** Names and addresses that have no room, in a box as narrow as a small column. */
export function Long() {
  return (
    <div style={{ fontFamily: "Arial", width: 220, padding: 8, boxSizing: "border-box" }}>
      <Mine
        name={wide}
        email={`${wide.toLowerCase()}@accounts.example.com`}
        trigger={{ variant: "row" }}
      />
      <Mine
        name="ليلى المنصوري"
        email="layla.almansouri@studio.example.com"
        trigger={{ variant: "row", size: "sm" }}
      />
    </div>
  );
}

/** A header that ends in the name of a plan: a short one, and one that has no room beside the lines. */
export function Plans() {
  return (
    <div style={{ fontFamily: "Arial", display: "flex", gap: 8 }}>
      {["Pro", "Enterprise plan"].map((plan) => (
        <UserMenu key={plan} name="Theodora Lindqvist" email="theo@example.com" label={plan}>
          <UserMenuTrigger />
          <UserMenuContent>
            <UserMenuHeader>
              <Badge variant="outline">{plan}</Badge>
            </UserMenuHeader>
          </UserMenuContent>
        </UserMenu>
      ))}
    </div>
  );
}
