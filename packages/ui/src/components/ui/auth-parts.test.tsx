import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AuthAddress,
  AuthDescription,
  AuthDivider,
  AuthErrand,
  AuthHeader,
  AuthIdentity,
  AuthLegal,
  AuthNotice,
  AuthPage,
  AuthPanel,
  AuthProviders,
  AuthSwitch,
  AuthTitle,
} from "./auth-parts.js";

const named = (...names: string[]) => names.map((name) => ({ id: name.toLowerCase(), name }));
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("AuthPage", () => {
  it("is one main with one h1, and keeps what lies behind from screen readers", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <AuthPage ref={ref} className="min-h-0" background={<p>Behind</p>}>
        <AuthPanel>
          <AuthHeader>
            <AuthTitle>Sign in</AuthTitle>
            <AuthDescription>Your plans wait.</AuthDescription>
          </AuthHeader>
          <AuthProviders providers={named("Northpass", "Keyring")} />
          <AuthDivider />
          <AuthNotice />
          <AuthIdentity value="ada@example.com" changeHref="/address" />
        </AuthPanel>
        <AuthSwitch question="New here?" action="Create an account" href="/sign-up" />
        <AuthLegal>
          You accept the <a href="/terms">terms</a>.
        </AuthLegal>
      </AuthPage>,
    );
    expect(screen.getByRole("main")).toBe(ref.current);
    expect(ref.current).toHaveClass("min-h-0");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sign in");
    expect(screen.getByText("Behind").closest("[aria-hidden=true]")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/sign-up",
    );
    // Words between two groups, and no line that hides them.
    expect(screen.queryByRole("separator")).toBeNull();
    expect(screen.getByText("or").closest("[aria-hidden=true]")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("says on the first line what the way is for, and has its words at the start if asked", () => {
    const { container } = render(
      <AuthPage words="start">
        <AuthPanel>
          <AuthErrand>To join Harbour Studio</AuthErrand>
          <AuthHeader>
            <AuthTitle>Create your account</AuthTitle>
          </AuthHeader>
        </AuthPanel>
      </AuthPage>,
    );
    expect(screen.getByText("To join Harbour Studio")).toHaveAttribute("data-slot", "auth-errand");
    expect(container.firstChild).toHaveAttribute("data-align", "center");
    expect(container.firstChild).toHaveAttribute("data-words", "start");
  });

  it("takes another level and another element, and an action of your own", () => {
    render(
      <AuthPage render={<div />}>
        <AuthTitle render={<h2 />}>Sign in again</AuthTitle>
        <AuthDivider>or with a code</AuthDivider>
        <AuthSwitch question="New here?" action={<button type="button">Join</button>} />
      </AuthPage>,
    );
    expect(screen.queryByRole("main")).toBeNull();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Sign in again");
    expect(screen.getByText("or with a code")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
    expect(button("Join")).toBeInTheDocument();
  });
});

describe("AuthAddress", () => {
  it("is whole, and wraps after the @ first", () => {
    render(
      <p>
        We wrote to <AuthAddress className="mine">ada@example.com</AuthAddress>.
      </p>,
    );
    const address = screen.getByText("ada@example.com");
    expect(address).toHaveClass("mine");
    expect(address.querySelector("wbr")?.previousSibling).toHaveTextContent("ada@");
    render(<AuthAddress>ada</AuthAddress>);
    expect(screen.getByText("ada").innerHTML).toBe("ada");
  });
});

describe("AuthNotice", () => {
  it("is there before it has anything to say, and says each tone in its own way", () => {
    const { container, rerender } = render(<AuthNotice>{null}</AuthNotice>);
    const alert = screen.getByRole("alert");
    const status = screen.getByRole("status");
    expect(container.firstChild).toHaveClass("absolute");
    rerender(<AuthNotice>The two don’t match.</AuthNotice>);
    expect(screen.getByRole("alert")).toBe(alert);
    expect(alert).toHaveTextContent("Error: The two don’t match.");
    expect(status).toBeEmptyDOMElement();
    expect(container.firstChild).not.toHaveClass("absolute");
    rerender(<AuthNotice toneLabel="Fehler:">Das passt nicht.</AuthNotice>);
    expect(alert).toHaveTextContent("Fehler: Das passt nicht.");
    rerender(<AuthNotice tone="info">You were signed out.</AuthNotice>);
    expect(alert).toBeEmptyDOMElement();
    expect(status).toHaveTextContent("You were signed out.");
    rerender(<AuthNotice>{""}</AuthNotice>);
    expect(container.firstChild).toHaveClass("absolute");
  });
});

describe("AuthIdentity", () => {
  it("writes the name for password managers, where nobody else meets it", async () => {
    render(
      <form aria-label="Password">
        <AuthIdentity value="ada@example.com" changeHref="/address" />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    expect(new FormData(form).get("username")).toBe("ada@example.com");
    expect(form.elements.namedItem("username")).toHaveAttribute("autocomplete", "username");
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Change" })).toHaveFocus();
    expect(screen.getByRole("link")).toHaveAccessibleDescription("ada@example.com");
  });

  it("changes on the page with onSwitch, and says more on a second line", async () => {
    const onSwitch = vi.fn();
    render(
      <AuthIdentity
        value="ada@example.com"
        detail="through Northpass"
        changeLabel="Not you?"
        onSwitch={onSwitch}
        avatar={null}
        name="email"
        data-testid="who"
      />,
    );
    const who = within(screen.getByTestId("who"));
    expect(who.getByText("through Northpass")).toBeInTheDocument();
    await userEvent.click(who.getByRole("button", { name: "Not you?" }));
    expect(onSwitch.mock.calls).toEqual([[]]);
    expect(screen.getByTestId("who").querySelector("input")).toHaveAttribute("name", "email");
    expect(screen.getByTestId("who").querySelector("[data-slot=avatar]")).toBeNull();
  });
});
