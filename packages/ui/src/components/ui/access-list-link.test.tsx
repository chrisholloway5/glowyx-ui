import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { AccessLink } from "../../lib/access-list-rules.js";
import { AccessListLink } from "./access-list-link.js";

const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
];
const url = "https://example.com/f/1";

function Own() {
  const [link, setLink] = useState<AccessLink>({ right: "view", url });
  return <AccessListLink link={link} rights={rights} onLinkChange={setLink} />;
}

describe("AccessListLink", () => {
  it("opens and closes the link, and shows its address only while open", async () => {
    const onLinkChange = vi.fn();
    const { rerender } = render(
      <AccessListLink link={{ right: null, url }} rights={rights} onLinkChange={onLinkChange} />,
    );
    expect(screen.queryByDisplayValue(url)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("combobox", { name: "Anyone with the link" }));
    await userEvent.click(await screen.findByRole("option", { name: "Can view" }));
    expect(onLinkChange).toHaveBeenLastCalledWith({ right: "view", url });
    rerender(
      <AccessListLink
        link={{ right: "view", url, until: "2027-05-03" }}
        rights={rights}
        onLinkChange={onLinkChange}
        locale="en-US"
      />,
    );
    expect(screen.getByDisplayValue(url)).toBeInTheDocument();
    expect(screen.getByText("until May 3, 2027")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("switch", { name: "Ask for a password" }));
    expect(onLinkChange).toHaveBeenLastCalledWith({
      right: "view",
      url,
      until: "2027-05-03",
      password: true,
    });
  });

  it("says what is open, busy and ending, and closes again", async () => {
    const onLinkChange = vi.fn(() => new Promise<void>(() => {}));
    const { rerender, container } = render(
      <AccessListLink
        link={{ right: null, url, until: "2027-05-03" }}
        rights={rights}
        onLinkChange={onLinkChange}
      />,
    );
    const root = () => container.firstElementChild;
    expect(root()).not.toHaveAttribute("data-open");
    expect(root()).not.toHaveAttribute("aria-busy");
    expect(screen.queryByText(/^until/)).not.toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveTextContent("Gets nothing");
    rerender(
      <AccessListLink link={{ right: "view", url }} rights={rights} onLinkChange={onLinkChange} />,
    );
    expect(root()).toHaveAttribute("data-open", "");
    expect(screen.queryByText(/^until/)).not.toBeInTheDocument();
    expect(screen.getByRole("switch")).not.toBeChecked();
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Gets nothing" }));
    expect(onLinkChange).toHaveBeenLastCalledWith({ right: null, url });
    expect(root()).toHaveAttribute("aria-busy", "true");
  });

  it("has words for a refusal without any", async () => {
    render(
      <AccessListLink
        link={{ right: "view", url }}
        rights={rights}
        onLinkChange={async () => {
          throw new Error("");
        }}
      />,
    );
    await userEvent.click(screen.getByRole("switch"));
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't work");
  });

  it("keeps the focus when the link is closed from outside", () => {
    const { rerender } = render(
      <AccessListLink link={{ right: "view", url }} rights={rights} onLinkChange={() => {}} />,
    );
    screen.getByRole("switch").focus();
    rerender(
      <AccessListLink link={{ right: null, url }} rights={rights} onLinkChange={() => {}} />,
    );
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("says a refusal", async () => {
    render(
      <AccessListLink
        link={{ right: "view", url }}
        rights={rights}
        onLinkChange={async () => {
          throw new Error("Links are off for this company");
        }}
      />,
    );
    await userEvent.click(screen.getByRole("switch"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Links are off for this company");
  });

  it("renders on a server, passes axe, merges className last and forwards ref", async () => {
    const link = { right: "view", url };
    expect(renderToString(<AccessListLink link={link} rights={rights} />)).toContain("link");
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <AccessListLink ref={ref} className="opacity-90" link={link} rights={rights} />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-90");
    await expectNoA11yViolations(document.body);
  });

  /** Questions that the test answers. */
  function waiting() {
    const answers: { yes: () => void; no: () => void }[] = [];
    const ask = vi.fn(
      () =>
        new Promise<void>((yes, no) => {
          answers.push({ yes, no: () => no(new Error("down")) });
        }),
    );
    return { ask, answers };
  }

  it("counts the latest change, and says nothing of a late answer to an older one", async () => {
    const { ask, answers } = waiting();
    render(<AccessListLink link={{ right: "view", url }} rights={rights} onLinkChange={ask} />);
    const password = screen.getByRole("switch", { name: "Ask for a password" });
    await userEvent.click(password);
    await userEvent.click(password);
    expect(ask).toHaveBeenCalledTimes(2);
    await act(async () => answers[0]?.no());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("drops what was refused once somebody else has changed the link", async () => {
    const { ask, answers } = waiting();
    const link = (password: boolean) => (
      <AccessListLink link={{ right: "view", url, password }} rights={rights} onLinkChange={ask} />
    );
    const { rerender } = render(link(false));
    await userEvent.click(screen.getByRole("switch", { name: "Ask for a password" }));
    await act(async () => answers[0]?.no());
    expect(screen.getByRole("alert")).toHaveTextContent("down");
    rerender(link(true));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("is text without a handler, and keeps the focus when the controls go", () => {
    const link = { right: "view", url, password: true };
    const { rerender } = render(
      <AccessListLink link={link} rights={rights} onLinkChange={() => {}} />,
    );
    screen.getByRole("switch", { name: "Ask for a password" }).focus();
    rerender(<AccessListLink link={link} rights={rights} />);
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByText("Can view")).toBeInTheDocument();
    expect(screen.getByText("Ask for a password")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveFocus();
    rerender(<AccessListLink link={{ right: null, url }} rights={rights} />);
    expect(screen.getByText("Gets nothing")).toBeInTheDocument();
  });

  it("keeps the app's own handlers and label", () => {
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const onKeyDownCapture = vi.fn();
    const { container } = render(
      <AccessListLink
        link={{ right: null, url }}
        rights={rights}
        {...{ onFocus, onKeyDown, onKeyDownCapture }}
        aria-label="Ours"
      />,
    );
    const part = container.querySelector("[data-slot=access-list-link]") as HTMLElement;
    expect(part).toHaveAttribute("aria-label", "Ours");
    fireEvent.focus(part);
    fireEvent.keyDown(part, { key: "a" });
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onKeyDownCapture).toHaveBeenCalled();
  });

  it("keeps the first of two quick changes in the second", async () => {
    const onLinkChange = vi.fn(() => new Promise(() => {}));
    render(
      <AccessListLink link={{ right: "view", url }} rights={rights} onLinkChange={onLinkChange} />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Can edit" }));
    await userEvent.click(screen.getByRole("switch"));
    expect(onLinkChange).toHaveBeenLastCalledWith({ right: "edit", url, password: true });
  });

  it("says that a link has ended", () => {
    const { container } = render(
      <AccessListLink
        link={{ right: "view", url, until: "2020-05-03" }}
        rights={rights}
        locale="en-US"
      />,
    );
    expect(container).not.toHaveTextContent("until");
  });

  it("has words for the copy button", () => {
    render(
      <AccessListLink
        link={{ right: "view", url }}
        rights={rights}
        copyLabels={{ copy: () => "Kopieren" }}
      />,
    );
    expect(screen.getByRole("button", { name: "Kopieren" })).toBeInTheDocument();
  });

  it("turns the password on by its words too, once", async () => {
    const onLinkChange = vi.fn();
    render(
      <AccessListLink link={{ right: "view", url }} rights={rights} onLinkChange={onLinkChange} />,
    );
    await userEvent.click(screen.getByText("Ask for a password"));
    expect(onLinkChange).toHaveBeenCalledTimes(1);
  });

  it("keeps the focus when a link that can't be changed is closed", () => {
    const { rerender } = render(<AccessListLink link={{ right: "view", url }} rights={rights} />);
    screen.getByRole("button").focus();
    rerender(<AccessListLink link={{ right: null, url }} rights={rights} />);
    expect(document.body).not.toHaveFocus();
  });

  it("shows what was chosen while it waits, and that it waits", async () => {
    render(
      <AccessListLink
        link={{ right: "view", url }}
        rights={rights}
        onLinkChange={() => new Promise(() => {})}
      />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Can edit" }));
    expect(screen.getByRole("combobox")).toHaveTextContent("Can edit");
  });

  /** Its own words, and those of the field for the address. */
  const said = () =>
    [...document.querySelectorAll("[data-slot=announcer]")].map((all) => all.textContent).join("");

  it("keeps showing what waits while the app gives the same link anew", async () => {
    const shown = () => (
      <AccessListLink
        link={{ right: "view", url }}
        rights={rights}
        onLinkChange={() => new Promise(() => {})}
      />
    );
    const { rerender } = render(shown());
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Can edit" }));
    rerender(shown());
    expect(screen.getByRole("combobox")).toHaveTextContent("Can edit");
  });

  it("says a right that is taken after the password was switched too", async () => {
    const answers: (() => void)[] = [];
    render(
      <AccessListLink
        link={{ right: "view", url }}
        rights={rights}
        onLinkChange={() => new Promise<void>((done) => answers.push(done))}
      />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Can edit" }));
    await userEvent.click(screen.getByRole("switch"));
    await act(async () => answers[1]?.());
    await waitFor(() => expect(said()).toContain("Can edit"));
  });

  it("doesn't say a refused change when somebody else makes it later", async () => {
    const shown = (right: string) => (
      <AccessListLink
        link={{ right, url }}
        rights={rights}
        onLinkChange={() => Promise.reject(new Error("No"))}
      />
    );
    const { rerender } = render(shown("view"));
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Can edit" }));
    await screen.findByRole("alert");
    rerender(shown("edit"));
    await act(() => new Promise((done) => setTimeout(done, 700)));
    expect(said()).toBe("");
  });

  it("says a change", async () => {
    const { container } = render(<Own />);
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Gets nothing" }));
    await waitFor(() =>
      expect(container.querySelector("[data-slot=announcer]")).toHaveTextContent("Gets nothing"),
    );
  });

  it("has our words for a refusal without any", async () => {
    render(
      <AccessListLink
        link={{ right: "view", url }}
        rights={rights}
        onLinkChange={() => Promise.reject()}
      />,
    );
    await userEvent.click(screen.getByRole("switch"));
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't work");
  });

  it("shows what the app has when its handler gives no promise", async () => {
    render(
      <AccessListLink link={{ right: "view", url }} rights={rights} onLinkChange={() => {}} />,
    );
    await userEvent.click(screen.getByRole("switch"));
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("goes back after a refusal, and asks anew from what the app has", async () => {
    const { ask, answers } = waiting();
    render(<AccessListLink link={{ right: "view", url }} rights={rights} onLinkChange={ask} />);
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Can edit" }));
    expect(screen.getByText("Saving")).toBeInTheDocument();
    await act(async () => answers[0]?.no());
    expect(screen.getByRole("combobox")).toHaveTextContent("Can view");
    await userEvent.click(screen.getByRole("switch"));
    expect(ask).toHaveBeenLastCalledWith({ right: "view", url, password: true });
    await act(() => new Promise((done) => setTimeout(done, 700)));
    expect(document.querySelector("[data-slot=announcer]")).toHaveTextContent("");
  });

  it("believes the app again once it has given the link anew", async () => {
    const { ask, answers } = waiting();
    const page = () => (
      <AccessListLink link={{ right: "view", url }} rights={rights} onLinkChange={ask} />
    );
    const { rerender } = render(page());
    await userEvent.click(screen.getByRole("switch"));
    await act(async () => answers[0]?.yes());
    expect(screen.getByRole("switch")).toBeChecked();
    rerender(page());
    expect(screen.getByRole("switch")).not.toBeChecked();
  });
});
